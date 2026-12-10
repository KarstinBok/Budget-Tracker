package app.netlify.japantripbudget;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.os.Build;

/**
 * The rest timer's heads-up (🏋️ Workouts): an alarm set by the page through
 * {@link MainActivity.Bridge#scheduleRest} that shows "10 seconds left" as a notification,
 * so it arrives even when the app is in the background and the page's own timers have stopped.
 * When the app is on screen, the page shows the warning itself, so no notification is posted.
 */
public class RestAlarmReceiver extends BroadcastReceiver {

    static final String CHANNEL = "rest-timer";
    static final int ID = 4210;

    @Override
    public void onReceive(Context context, Intent intent) {
        if (MainActivity.onScreen) return;
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        createChannel(nm);
        Intent open = new Intent(context, MainActivity.class)
                .setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent tap = PendingIntent.getActivity(context, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification n = new Notification.Builder(context, CHANNEL)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(text(intent.getStringExtra("title"), "⏱ 10 seconds left"))
                .setContentText(text(intent.getStringExtra("text"), "Rest is nearly over. Get ready for your next set!"))
                .setCategory(Notification.CATEGORY_ALARM)
                .setContentIntent(tap)
                .setAutoCancel(true)
                .setTimeoutAfter(60_000)
                .build();
        nm.notify(ID, n);
    }

    private static String text(String value, String fallback) {
        return value == null || value.isEmpty() ? fallback : value;
    }

    static void createChannel(NotificationManager nm) {
        if (nm.getNotificationChannel(CHANNEL) != null) return;
        NotificationChannel ch = new NotificationChannel(CHANNEL, "Rest timer", NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription("A heads-up 10 seconds before a rest between sets ends");
        ch.enableVibration(true);
        ch.setVibrationPattern(new long[] {0, 400, 150, 400});
        ch.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION),
                new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).build());
        nm.createNotificationChannel(ch);
    }

    private static PendingIntent pending(Context context, String title, String text) {
        Intent i = new Intent(context, RestAlarmReceiver.class).putExtra("title", title).putExtra("text", text);
        return PendingIntent.getBroadcast(context, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** Sets (or moves) the one rest alarm, at a wall-clock time in milliseconds. */
    static void schedule(Context context, long at, String title, String text) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        PendingIntent pi = pending(context, title, text);
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || am.canScheduleExactAlarms()) {
            am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        } else {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi); // may be a little late
        }
    }

    static void cancel(Context context) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        am.cancel(pending(context, null, null));
        ((NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE)).cancel(ID);
    }
}
