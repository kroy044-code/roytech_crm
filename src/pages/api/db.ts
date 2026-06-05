import { NextApiRequest, NextApiResponse } from 'next';
import { 
  loadDatabase, saveDatabase, logDatabaseAction 
} from '../../lib/mysql';
import { Lead, User, InternalMessage, AuditLog, Notification } from '../../types';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  // Always query database
  const db = loadDatabase();

  const { method } = req;

  if (method === 'GET') {
    return res.status(200).json(db);
  }

  if (method === 'POST') {
    const { action, payload } = req.body;

    if (!action) {
      return res.status(400).json({ error: 'Database transaction needs action flag parameters.' });
    }

    try {
      switch (action) {
        case 'add_lead': {
          const lead = payload as Lead;
          db.leads = [lead, ...db.leads];
          saveDatabase(db);
          logDatabaseAction('TX', `Transaction COMMIT. INSERT INTO leads VALUES (id=${lead.id}, name=${lead.applicantName}).`);
          break;
        }

        case 'update_lead': {
          const updatedLead = payload as Lead;
          db.leads = db.leads.map(l => l.id === updatedLead.id ? updatedLead : l);
          saveDatabase(db);
          logDatabaseAction('TX', `Transaction COMMIT. UPDATE leads SET status='${updatedLead.status}' WHERE id='${updatedLead.id}'.`);
          break;
        }

        case 'delete_lead': {
          const { leadId } = payload;
          db.leads = db.leads.filter(l => l.id !== leadId);
          saveDatabase(db);
          logDatabaseAction('TX', `Transaction COMMIT. DELETE FROM leads WHERE id='${leadId}'.`);
          break;
        }

        case 'add_user': {
          const user = payload as User;
          db.users.push(user);
          saveDatabase(db);
          logDatabaseAction('TX', `Transaction COMMIT. INSERT INTO users VALUES (id=${user.id}, email=${user.email}).`);
          break;
        }

        case 'update_user': {
          const updatedUser = payload as User;
          db.users = db.users.map(u => u.id === updatedUser.id ? updatedUser : u);
          saveDatabase(db);
          logDatabaseAction('TX', `Transaction COMMIT. UPDATE users SET active=${updatedUser.active} WHERE id='${updatedUser.id}'.`);
          break;
        }

        case 'remove_user': {
          const { userId } = payload;
          db.users = db.users.filter(u => u.id !== userId);
          saveDatabase(db);
          logDatabaseAction('TX', `Transaction COMMIT. DELETE FROM users WHERE id='${userId}'.`);
          break;
        }

        case 'send_message': {
          const message = payload as InternalMessage;
          db.messages = [message, ...db.messages];
          saveDatabase(db);
          logDatabaseAction('TX', `Transaction COMMIT. INSERT INTO messages VALUES (id=${message.id}, title=${message.title}).`);
          break;
        }

        case 'add_reply': {
          const { messageId, reply } = payload;
          db.messages = db.messages.map(m => {
            if (m.id === messageId) {
              return {
                ...m,
                read: true,
                replies: [...(m.replies || []), reply]
              };
            }
            return m;
          });
          saveDatabase(db);
          logDatabaseAction('TX', `Transaction COMMIT. UPDATE messages SET replies_json = append WHERE id='${messageId}'.`);
          break;
        }

        case 'add_audit': {
          const log = payload as AuditLog;
          db.audit_logs.push(log);
          saveDatabase(db);
          logDatabaseAction('INFO', `Audit Entry: [${log.action}] by ${log.userName}.`);
          break;
        }

        case 'add_notification': {
          const notif = payload as Notification;
          db.notifications = [notif, ...db.notifications];
          saveDatabase(db);
          break;
        }

        case 'import_backup': {
          const { leads, users } = payload;
          if (leads) db.leads = leads;
          if (users) db.users = users;
          saveDatabase(db);
          logDatabaseAction('INFO', `Database RESTORATION complete. All indexing maps aligned.`);
          break;
        }

        case 'system_reset': {
          db.leads = [];
          db.users = db.users.filter(u => u.id === 'mgr_1'); // retain manager account
          db.messages = [];
          db.audit_logs = [];
          db.notifications = [];
          saveDatabase(db);
          logDatabaseAction('INFO', `Database truncate executed. Database tables cleared to default state.`);
          break;
        }

        default:
          return res.status(400).json({ error: `Relational operation "${action}" undefined.` });
      }

      return res.status(200).json(db);

    } catch (err: any) {
      logDatabaseAction('ERROR', `Transaction ROLLBACK: ${err.message}`);
      return res.status(500).json({ error: err.message || 'Database transaction failed.' });
    }
  }

  return res.status(405).json({ error: 'Method unsupported.' });
}
