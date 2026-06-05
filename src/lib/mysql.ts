import fs from 'fs';
import path from 'path';
import { Lead, User, InternalMessage, AuditLog, Notification, UserRole } from '../types';

// Let's store the database file in /tmp or in the local project directory
const DB_FILE = '/tmp/roytech_mysql_db.json';

export interface MySQLServerState {
  version: string;
  port: number;
  bindAddress: string;
  uptimeStart: number; // timestamp
  connectionCount: number;
  queryCount: number;
  activeTransactions: number;
}

export interface SQLQueryResult {
  columns: string[];
  rows: any[];
  affectedRows: number;
  executionTimeMs: number;
  error?: string;
  message?: string;
}

export interface DatabaseSchema {
  leads: Lead[];
  users: User[];
  messages: InternalMessage[];
  audit_logs: AuditLog[];
  notifications: Notification[];
  mysql_logs: Array<{
    id: string;
    timestamp: string;
    type: 'INFO' | 'QUERY' | 'CONNECT' | 'ERROR' | 'TX';
    message: string;
  }>;
}

const DEFAULT_USERS: User[] = [
  {
    id: 'mgr_1',
    username: 'kroy044@gmail.com',
    password: 'Ashkar123',
    name: 'Karan Roy',
    role: 'Manager',
    email: 'kroy044@gmail.com',
    mobile: '9518781414',
    permissions: ['all_access'],
    active: true,
    commissionRate: 1.0,
    createdAt: '2026-06-01'
  }
];

// Helper to load or initialize db
export function loadDatabase(): DatabaseSchema {
  try {
    if (fs.existsSync(DB_FILE)) {
      const content = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(content);
      // Double check all fields exist
      return {
        leads: parsed.leads || [],
        users: parsed.users || DEFAULT_USERS,
        messages: parsed.messages || [],
        audit_logs: parsed.audit_logs || [],
        notifications: parsed.notifications || [],
        mysql_logs: parsed.mysql_logs || [
          {
            id: `log_${Date.now()}`,
            timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
            type: 'INFO',
            message: 'MySQL daemon initializing; storage set to /tmp/roytech_mysql_db.json'
          }
        ]
      };
    }
  } catch (error) {
    console.error('Failed to load local database, resetting...', error);
  }

  // Initial seeding
  const defaultDb: DatabaseSchema = {
    leads: [],
    users: DEFAULT_USERS,
    messages: [],
    audit_logs: [],
    notifications: [],
    mysql_logs: [
      {
        id: `init_1`,
        timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
        type: 'INFO',
        message: 'MySQL Community Server 8.0.35 initialized on port 3306.'
      },
      {
        id: `init_2`,
        timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
        type: 'INFO',
        message: 'System schema compiled successfully: tables [leads, users, messages, audit_logs, notifications] compiled.'
      },
      {
        id: `init_3`,
        timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
        type: 'CONNECT',
        message: 'Established internal multiplex connection pool root@localhost.'
      }
    ]
  };
  saveDatabase(defaultDb);
  return defaultDb;
}

export function saveDatabase(data: DatabaseSchema) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (error) {
    console.error('Failed to save relational database to file', error);
  }
}

export function logDatabaseAction(
  type: 'INFO' | 'QUERY' | 'CONNECT' | 'ERROR' | 'TX',
  message: string
) {
  const db = loadDatabase();
  db.mysql_logs.push({
    id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
    timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
    type,
    message
  });
  // Limit to last 200 logs
  if (db.mysql_logs.length > 200) {
    db.mysql_logs = db.mysql_logs.slice(db.mysql_logs.length - 200);
  }
  saveDatabase(db);
}

// ----------------- SQL Query Parser Compiler -----------------
export function executeSQLQuery(sqlStatement: string): SQLQueryResult {
  const start = Date.now();
  const db = loadDatabase();
  
  // Clean query formatting
  let cleanSql = sqlStatement.trim().replace(/\s+/g, ' ');
  // Remove trailing optional semicolon
  if (cleanSql.endsWith(';')) {
    cleanSql = cleanSql.slice(0, -1);
  }

  const queryLower = cleanSql.toLowerCase();
  
  try {
    // Increment query counter
    db.mysql_logs.push({
      id: `sql_${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      type: 'QUERY',
      message: `Received sql: "${cleanSql}"`
    });
    saveDatabase(db);

    // 1. SHOW TABLES
    if (queryLower === 'show tables') {
      const tables = ['leads', 'users', 'messages', 'audit_logs', 'notifications'];
      return {
        columns: ['Tables_in_roytech_sourcing'],
        rows: tables.map(t => ({ Tables_in_roytech_sourcing: t })),
        affectedRows: 0,
        executionTimeMs: Date.now() - start,
        message: 'Database schema listed.'
      };
    }

    // 2. SHOW VARIABLES / STATUS
    if (queryLower.startsWith('show variables') || queryLower.startsWith('show status')) {
      const vars = [
        { Variable_name: 'version', Value: '8.0.35-community' },
        { Variable_name: 'port', Value: '3306' },
        { Variable_name: 'bind_address', Value: '127.0.0.1' },
        { Variable_name: 'max_connections', Value: '150' },
        { Variable_name: 'character_set_database', Value: 'utf8mb4' },
        { Variable_name: 'collation_database', Value: 'utf8mb4_0900_ai_ci' },
        { Variable_name: 'innodb_version', Value: '8.0.35' },
        { Variable_name: 'ssl_cipher', Value: 'TLS_AES_256_GCM_SHA384' }
      ];
      return {
        columns: ['Variable_name', 'Value'],
        rows: vars,
        affectedRows: 0,
        executionTimeMs: Date.now() - start
      };
    }

    // 3. DESCRIBE <table>
    if (queryLower.startsWith('describe ') || queryLower.startsWith('desc ')) {
      const parts = cleanSql.split(' ');
      const tableName = parts[1].toLowerCase();
      
      if (!['leads', 'users', 'messages', 'audit_logs', 'notifications'].includes(tableName)) {
        throw new Error(`Table 'roytech_sourcing.${tableName}' doesn't exist`);
      }

      let descCols: any[] = [];
      if (tableName === 'leads') {
        descCols = [
          { Field: 'id', Type: 'varchar(50)', Null: 'NO', Key: 'PRI', Default: 'NULL' },
          { Field: 'applicationNumber', Type: 'varchar(30)', Null: 'NO', Key: 'UNI', Default: 'NULL' },
          { Field: 'applicantName', Type: 'varchar(100)', Null: 'NO', Key: '', Default: 'NULL' },
          { Field: 'coApplicantName', Type: 'varchar(100)', Null: 'YES', Key: '', Default: 'NULL' },
          { Field: 'mobile', Type: 'varchar(15)', Null: 'NO', Key: '', Default: 'NULL' },
          { Field: 'email', Type: 'varchar(100)', Null: 'NO', Key: '', Default: 'NULL' },
          { Field: 'loanType', Type: 'varchar(40)', Null: 'NO', Key: '', Default: 'NULL' },
          { Field: 'amount', Type: 'decimal(15,2)', Null: 'NO', Key: '', Default: 'NULL' },
          { Field: 'status', Type: 'varchar(30)', Null: 'NO', Key: 'MUL', Default: 'New Lead' },
          { Field: 'agentId', Type: 'varchar(50)', Null: 'NO', Key: 'MUL', Default: 'NULL' },
          { Field: 'agentName', Type: 'varchar(100)', Null: 'NO', Key: '', Default: 'NULL' },
          { Field: 'date', Type: 'date', Null: 'NO', Key: '', Default: 'NULL' },
          { Field: 'location', Type: 'varchar(200)', Null: 'NO', Key: '', Default: 'NULL' }
        ];
      } else if (tableName === 'users') {
        descCols = [
          { Field: 'id', Type: 'varchar(50)', Null: 'NO', Key: 'PRI', Default: 'NULL' },
          { Field: 'username', Type: 'varchar(100)', Null: 'NO', Key: 'UNI', Default: 'NULL' },
          { Field: 'password', Type: 'varchar(100)', Null: 'NO', Key: '', Default: 'NULL' },
          { Field: 'name', Type: 'varchar(100)', Null: 'NO', Key: '', Default: 'NULL' },
          { Field: 'role', Type: 'varchar(20)', Null: 'NO', Key: '', Default: 'NULL' },
          { Field: 'email', Type: 'varchar(100)', Null: 'NO', Key: '', Default: 'NULL' },
          { Field: 'active', Type: 'tinyint(1)', Null: 'NO', Key: '', Default: '1' }
        ];
      } else {
        descCols = [
          { Field: 'id', Type: 'varchar(50)', Null: 'NO', Key: 'PRI', Default: 'NULL' },
          { Field: 'date/timestamp', Type: 'varchar(50)', Null: 'NO', Key: '', Default: 'NULL' },
          { Field: 'content/description', Type: 'text', Null: 'YES', Key: '', Default: 'NULL' }
        ];
      }

      return {
        columns: ['Field', 'Type', 'Null', 'Key', 'Default'],
        rows: descCols,
        affectedRows: 0,
        executionTimeMs: Date.now() - start
      };
    }

    // 4. SELECT PARSER
    if (queryLower.startsWith('select')) {
      // Very basic structural regex parsing for SQL: Select [cols] From [table] Where [filters] Group By [col] Limit [num]
      const selectMatch = cleanSql.match(/^select\s+(.+?)\s+from\s+(\w+)(?:\s+where\s+(.+?))?(?:\s+group\s+by\s+(.+?))?(?:\s+order\s+by\s+(.+?))?(?:\s+limit\s+(\d+))?$/i);
      
      if (!selectMatch) {
         // Fallback selecting everything if columns match simply: select * from tables
         const simpleMatch = cleanSql.match(/^select\s+\*\s+from\s+(\w+)$/i);
         if (simpleMatch) {
            const table = simpleMatch[1].toLowerCase() as keyof DatabaseSchema;
            if (!db[table] || !Array.isArray(db[table])) {
              throw new Error(`Table 'roytech_sourcing.${table}' does not exist`);
            }
            const dataTable = db[table] as any[];
            const columns = dataTable.length > 0 ? Object.keys(dataTable[0]) : ['id'];
            return {
              columns,
              rows: dataTable,
              affectedRows: 0,
              executionTimeMs: Date.now() - start
            };
         }
         throw new Error("Syntax Error: Complex SELECT expression could not be serialized by virtual MySQL engine checker.");
      }

      const [, colExpr, tableName, whereExpr, groupByExpr, orderByExpr, limitExpr] = selectMatch;
      const targetTable = tableName.trim().toLowerCase() as keyof DatabaseSchema;
      
      if (!db[targetTable] || !Array.isArray(db[targetTable])) {
        throw new Error(`Table 'roytech_sourcing.${targetTable}' doesn't exist`);
      }

      let sourceData = [...(db[targetTable] as any[])];

      // Filtering (WHERE)
      if (whereExpr) {
        sourceData = filterRows(sourceData, whereExpr);
      }

      // Ordering (ORDER BY)
      if (orderByExpr) {
        const orderParts = orderByExpr.trim().split(' ');
        const orderCol = orderParts[0];
        const dir = orderParts[1]?.toLowerCase() === 'desc' ? -1 : 1;
        sourceData.sort((a, b) => {
          if (a[orderCol] === undefined || b[orderCol] === undefined) return 0;
          if (a[orderCol] < b[orderCol]) return -1 * dir;
          if (a[orderCol] > b[orderCol]) return 1 * dir;
          return 0;
        });
      }

      // Projected columns processing
      let finalRows: any[] = [];
      let finalCols: string[] = [];

      const selectCols = colExpr.split(',').map(s => s.trim());

      // GROUP BY processing
      if (groupByExpr) {
        const groupCol = groupByExpr.trim();
        const groups: Record<string, any[]> = {};
        sourceData.forEach(row => {
          const val = row[groupCol] !== undefined ? String(row[groupCol]) : 'NULL';
          if (!groups[val]) groups[val] = [];
          groups[val].push(row);
        });

        // Generate aggregate groupings
        finalRows = Object.entries(groups).map(([groupVal, rows]) => {
          const mappedRow: any = { [groupCol]: groupVal };
          selectCols.forEach(col => {
            const colLower = col.toLowerCase();
            if (colLower === groupCol.toLowerCase() || col === '*') {
              return;
            }
            // Basic COUNT aggregate
            if (colLower.startsWith('count(')) {
              mappedRow[col] = rows.length;
            } else if (colLower.startsWith('sum(')) {
              const matches = col.match(/sum\((.+?)\)/i);
              const sumCol = matches ? matches[1].trim() : '';
              mappedRow[col] = rows.reduce((s, r) => s + (Number(r[sumCol]) || 0), 0);
            } else if (colLower.startsWith('avg(')) {
              const matches = col.match(/avg\((.+?)\)/i);
              const avgCol = matches ? matches[1].trim() : '';
              const rSum = rows.reduce((s, r) => s + (Number(r[avgCol]) || 0), 0);
              mappedRow[col] = rows.length ? (rSum / rows.length) : 0;
            } else {
              // Just take first record's value as default
              mappedRow[col] = rows[0][col] || null;
            }
          });
          return mappedRow;
        });

        finalCols = selectCols;
      } else {
        // Standard SELECT columns selection
        if (selectCols.length === 1 && selectCols[0] === '*') {
          finalRows = sourceData;
          finalCols = sourceData.length > 0 ? Object.keys(sourceData[0]) : ['id'];
        } else {
          finalRows = sourceData.map(row => {
            const compiled: any = {};
            selectCols.forEach(col => {
              const colLower = col.toLowerCase();
              if (colLower.startsWith('sum(')) {
                const inner = col.match(/sum\((.+?)\)/i)?.[1].trim() || '';
                compiled[col] = sourceData.reduce((s, r) => s + (Number(r[inner]) || 0), 0);
              } else if (colLower === 'count(*)' || colLower === 'count(id)') {
                compiled[col] = sourceData.length;
              } else {
                compiled[col] = row[col] === undefined ? null : row[col];
              }
            });
            return compiled;
          });
          finalCols = selectCols;
        }
      }

      // LIMIT Processing
      if (limitExpr) {
        const lim = parseInt(limitExpr);
        finalRows = finalRows.slice(0, lim);
      }

      return {
        columns: finalCols,
        rows: finalRows,
        affectedRows: 0,
        executionTimeMs: Date.now() - start
      };
    }

    // 5. UPDATE PARSER
    if (queryLower.startsWith('update')) {
      const updateMatch = cleanSql.match(/^update\s+(\w+)\s+set\s+(.+?)(?:\s+where\s+(.+?))?$/i);
      if (!updateMatch) {
        throw new Error('Syntax Error: Supported format: UPDATE <table> SET <col>=<val> WHERE <condition>');
      }

      const [, tableName, setExpr, whereExpr] = updateMatch;
      const targetTable = tableName.trim().toLowerCase() as keyof DatabaseSchema;

      if (!db[targetTable] || !Array.isArray(db[targetTable])) {
        throw new Error(`Table 'roytech_sourcing.${targetTable}' doesn't exist`);
      }

      // Parse SET fields
      const sets: Record<string, any> = {};
      setExpr.split(',').forEach(item => {
        const [k, v] = item.split('=').map(x => x.trim());
        let val: any = v.replace(/^['"]|['"]$/g, ''); // strip quotes
        if (val.toLowerCase() === 'true') val = true;
        else if (val.toLowerCase() === 'false') val = false;
        else if (val.toLowerCase() === 'null') val = null;
        else if (!isNaN(Number(val))) val = Number(val);
        sets[k] = val;
      });

      // Filter affected rows
      let tableRows = [...(db[targetTable] as any[])];
      let affectedIndices: number[] = [];

      for (let i = 0; i < tableRows.length; i++) {
        if (!whereExpr || matchRowCondition(tableRows[i], whereExpr)) {
          affectedIndices.push(i);
        }
      }

      // Perform updates
      affectedIndices.forEach(idx => {
        tableRows[idx] = { ...tableRows[idx], ...sets };
      });

      // Save database changes
      (db as any)[targetTable] = tableRows;
      
      // Log audit track
      logDatabaseAction('TX', `Transaction COMMIT. Updated ${affectedIndices.length} rows in table ${targetTable}.`);
      saveDatabase(db);

      return {
        columns: ['affected_rows', 'message'],
        rows: [{ affected_rows: affectedIndices.length, message: `Query OK, ${affectedIndices.length} rows affected.` }],
        affectedRows: affectedIndices.length,
        executionTimeMs: Date.now() - start,
        message: `Query OK, ${affectedIndices.length} rows affected.`
      };
    }

    // 6. DELETE PARSER
    if (queryLower.startsWith('delete')) {
      const deleteMatch = cleanSql.match(/^delete\s+from\s+(\w+)(?:\s+where\s+(.+?))?$/i);
      if (!deleteMatch) {
         throw new Error('Syntax Error: Supported format: DELETE FROM <table> WHERE <condition>');
      }

      const [, tableName, whereExpr] = deleteMatch;
      const targetTable = tableName.trim().toLowerCase() as keyof DatabaseSchema;

      if (!db[targetTable] || !Array.isArray(db[targetTable])) {
        throw new Error(`Table 'roytech_sourcing.${targetTable}' doesn't exist`);
      }

      let originalLength = (db[targetTable] as any[]).length;
      let remaining: any[] = [];
      if (whereExpr) {
        remaining = (db[targetTable] as any[]).filter(row => !matchRowCondition(row, whereExpr));
      } else {
        remaining = []; // Truncate table
      }

      const affected = originalLength - remaining.length;
      (db as any)[targetTable] = remaining;

      logDatabaseAction('TX', `Transaction COMMIT. Purged ${affected} records from table ${targetTable}.`);
      saveDatabase(db);

      return {
        columns: ['affected_rows', 'message'],
        rows: [{ affected_rows: affected, message: `Query OK, ${affected} rows deleted.` }],
        affectedRows: affected,
        executionTimeMs: Date.now() - start,
        message: `Query OK, ${affected} rows deleted.`
      };
    }

    // 7. INSERT PARSER
    if (queryLower.startsWith('insert')) {
      const insertMatch = cleanSql.match(/^insert\s+into\s+(\w+)\s*\((.+?)\)\s*values\s*\((.+?)\)$/i);
      if (!insertMatch) {
        throw new Error('Syntax Error: Supported format: INSERT INTO <table> (col1, col2) VALUES (val1, val2)');
      }

      const [, tableName, colsStr, valsStr] = insertMatch;
      const targetTable = tableName.trim().toLowerCase() as keyof DatabaseSchema;

      if (!db[targetTable] || !Array.isArray(db[targetTable])) {
        throw new Error(`Table 'roytech_sourcing.${targetTable}' doesn't exist`);
      }

      const columns = colsStr.split(',').map(c => c.trim());
      const values = valsStr.split(',').map(v => {
        let valObj: any = v.trim().replace(/^['"]|['"]$/g, '');
        if (valObj.toLowerCase() === 'true') valObj = true;
        else if (valObj.toLowerCase() === 'false') valObj = false;
        else if (valObj.toLowerCase() === 'null') valObj = null;
        else if (!isNaN(Number(valObj))) valObj = Number(valObj);
        return valObj;
      });

      if (columns.length !== values.length) {
        throw new Error('Column count doesn\'t match value count at row 1');
      }

      const newRecord: any = {
        id: `row_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`
      };

      columns.forEach((col, index) => {
        newRecord[col] = values[index];
      });

      // Special JSON schema fields parsing on items loaded dynamically inside CRM
      if (targetTable === 'leads') {
        newRecord.applicationNumber = newRecord.applicationNumber || `RT${Date.now().toString().substring(7)}`;
        newRecord.documents = newRecord.documents || [];
        newRecord.history = newRecord.history || [];
        newRecord.date = newRecord.date || new Date().toISOString().split('T')[0];
      }

      (db[targetTable] as any[]).push(newRecord);
      
      logDatabaseAction('TX', `Transaction COMMIT. Registered new record in table ${targetTable}.`);
      saveDatabase(db);

      return {
        columns: ['affected_rows', 'inserted_id'],
        rows: [{ affected_rows: 1, inserted_id: newRecord.id }],
        affectedRows: 1,
        executionTimeMs: Date.now() - start,
        message: 'Query OK, 1 row affected.'
      };
    }

    throw new Error(`Command not recognized or unsupported SQL operator close to your token sequence.`);

  } catch (err: any) {
    db.mysql_logs.push({
      id: `err_${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      type: 'ERROR',
      message: `${err.message || err}`
    });
    saveDatabase(db);

    return {
      columns: ['error_message'],
      rows: [{ error_message: err.message || 'Unknown execution sequence error.' }],
      affectedRows: 0,
      executionTimeMs: Date.now() - start,
      error: err.message || 'Execution error.'
    };
  }
}

// Logical filters evaluation helpers
function filterRows(rows: any[], whereExpr: string): any[] {
  return rows.filter(row => matchRowCondition(row, whereExpr));
}

function matchRowCondition(row: any, whereExpr: string): boolean {
  // Parse simple expressions like status = 'Documents Pending' or amount > 500000 or agentId = 'agt_1'
  let expr = whereExpr.trim();
  
  // Basic OR separator
  if (expr.toLowerCase().includes(' or ')) {
    const parts = expr.split(/\s+or\s+/i);
    return parts.some(p => matchExpressionAtom(row, p));
  }
  // Basic AND separator
  if (expr.toLowerCase().includes(' and ')) {
    const parts = expr.split(/\s+and\s+/i);
    return parts.every(p => matchExpressionAtom(row, p));
  }

  return matchExpressionAtom(row, expr);
}

function matchExpressionAtom(row: any, atom: string): boolean {
  const match = atom.trim().match(/^(\w+)\s*(=|!=|>|<|>=|<=|like)\s*(.+)$/i);
  if (!match) return true; // fallback to true

  const [, field, operator, rawVal] = match;
  if (row[field] === undefined) return false;

  let val = rawVal.trim().replace(/^['"]|['"]$/g, ''); // strip quotes
  const rowVal = row[field];

  const op = operator.toLowerCase();

  if (op === '=') {
    return String(rowVal).toLowerCase() === val.toLowerCase();
  }
  if (op === '!=') {
    return String(rowVal).toLowerCase() !== val.toLowerCase();
  }
  if (op === '>') {
    return Number(rowVal) > Number(val);
  }
  if (op === '<') {
    return Number(rowVal) < Number(val);
  }
  if (op === '>=') {
    return Number(rowVal) >= Number(val);
  }
  if (op === '<=') {
    return Number(rowVal) <= Number(val);
  }
  if (op === 'like') {
    // Basic like mapping: e.g. %Mumbai%
    const wildcard = val.replace(/%/g, '').toLowerCase();
    return String(rowVal).toLowerCase().includes(wildcard);
  }

  return false;
}
