package it.studioab.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.view.View;
import android.widget.RemoteViews;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/** Widget "Oggi" per la schermata Home: attività di oggi e in ritardo, pulsanti Detta e Nuova. */
public class TodayWidget extends AppWidgetProvider {

    public static final String PREFS = "studioab_widget";
    private static final int[] ROWS = { R.id.w_row1, R.id.w_row2, R.id.w_row3, R.id.w_row4, R.id.w_row5, R.id.w_row6 };
    private static final int[] DOTS = { R.id.w_dot1, R.id.w_dot2, R.id.w_dot3, R.id.w_dot4, R.id.w_dot5, R.id.w_dot6 };
    private static final int[] TITLES = { R.id.w_t1, R.id.w_t2, R.id.w_t3, R.id.w_t4, R.id.w_t5, R.id.w_t6 };
    private static final int[] METAS = { R.id.w_m1, R.id.w_m2, R.id.w_m3, R.id.w_m4, R.id.w_m5, R.id.w_m6 };
    private static final int[] PRIO = { 0xFF7A7F8A, 0xFF4A7BD8, 0xFFE39A2F, 0xFFE0475F };

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        render(ctx, mgr, ids);
    }

    private static PendingIntent link(Context ctx, String url, int code) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url), ctx, MainActivity.class);
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(ctx, code, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    public static void render(Context ctx, AppWidgetManager mgr, int[] ids) {
        if (ids == null || ids.length == 0) return;
        String today = new SimpleDateFormat("yyyy-MM-dd", Locale.ITALY).format(Calendar.getInstance().getTime());
        List<JSONObject> list = new ArrayList<>();
        int late = 0;
        try {
            String raw = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("data", "{\"items\":[]}");
            JSONArray arr = new JSONObject(raw).optJSONArray("items");
            if (arr != null) {
                for (int k = 0; k < arr.length(); k++) {
                    JSONObject o = arr.getJSONObject(k);
                    String d = o.optString("d", "");
                    if (d.compareTo(today) <= 0) {
                        list.add(o);
                        if (d.compareTo(today) < 0) late++;
                    }
                }
            }
        } catch (Exception ignored) { }

        for (int id : ids) {
            RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_today);
            v.setTextViewText(R.id.w_count, list.isEmpty() ? "Tutto fatto" : list.size() + (list.size() == 1 ? " attività" : " attività") + (late > 0 ? " · " + late + " in ritardo" : ""));
            v.setOnClickPendingIntent(R.id.w_head, link(ctx, "studioab://today", 1));
            v.setOnClickPendingIntent(R.id.w_mic, link(ctx, "studioab://dictate", 2));
            v.setOnClickPendingIntent(R.id.w_add, link(ctx, "studioab://new", 3));
            v.setViewVisibility(R.id.w_empty, list.isEmpty() ? View.VISIBLE : View.GONE);
            for (int r = 0; r < ROWS.length; r++) {
                if (r < list.size()) {
                    JSONObject o = list.get(r);
                    String d = o.optString("d", "");
                    String h = o.optString("h", "");
                    int p = Math.max(0, Math.min(3, o.optInt("p", 0)));
                    boolean isLate = d.compareTo(today) < 0;
                    v.setViewVisibility(ROWS[r], View.VISIBLE);
                    v.setTextViewText(TITLES[r], o.optString("t", ""));
                    v.setTextViewText(METAS[r], isLate ? "In ritardo" : (h.isEmpty() ? "Oggi" : h));
                    v.setTextColor(METAS[r], isLate ? 0xFFFF8A9B : 0xFF9298A3);
                    v.setTextColor(DOTS[r], PRIO[p]);
                    v.setOnClickPendingIntent(ROWS[r], link(ctx, "studioab://task/" + o.optString("id", ""), 100 + r));
                } else {
                    v.setViewVisibility(ROWS[r], View.GONE);
                }
            }
            v.setViewVisibility(R.id.w_more, list.size() > ROWS.length ? View.VISIBLE : View.GONE);
            v.setTextViewText(R.id.w_more, "+ altre " + Math.max(0, list.size() - ROWS.length));
            mgr.updateAppWidget(id, v);
        }
    }
}
