import cron, { type ScheduledTask } from 'node-cron';
import { recoverStuckProcessing } from '../services/document-processing.service';
import { dispatchDueReminders } from '../services/reminder.service';

let task: ScheduledTask | null = null;

export function startReminderJob(): void {
  if (task) return;
  task = cron.schedule('* * * * *', async () => {
    try {
      await dispatchDueReminders();
      await recoverStuckProcessing();
    } catch (error) {
      console.error('Scheduled reminder job error', error instanceof Error ? error.message : '');
    }
  });
}

export function stopReminderJob(): void {
  if (!task) return;
  task.stop();
  task = null;
}
