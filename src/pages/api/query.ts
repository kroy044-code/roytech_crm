import { NextApiRequest, NextApiResponse } from 'next';
import { executeSQLQuery } from '../../lib/mysql';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method unsupported. Use POST.' });
  }

  const { query } = req.body;

  if (typeof query !== 'string' || !query.trim()) {
    return res.status(400).json({ error: 'Relational query param "query" as a non-empty string is required.' });
  }

  try {
    const queryResult = executeSQLQuery(query);
    return res.status(200).json(queryResult);
  } catch (err: any) {
    return res.status(200).json({
      columns: ['error'],
      rows: [{ error: err.message || 'Severe compile exception in SQL dialect sequence.' }],
      affectedRows: 0,
      executionTimeMs: 0,
      error: err.message || 'Execution error.'
    });
  }
}
