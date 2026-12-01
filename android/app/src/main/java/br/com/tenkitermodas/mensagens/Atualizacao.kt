package br.com.tenkitermodas.mensagens

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.os.Bundle
import android.view.Gravity
import android.widget.LinearLayout
import android.widget.TextView
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.cancel
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

/**
 * 2.7.0 (auditoria de 30/11/2026, fase F): o app avisa no PAINEL quando está desatualizado, para ninguém ficar numa
 * versão antiga sem saber. Duas fontes públicas do site (sem credenciais): android/latest.json (última versão) e
 * android/minimo.json (versão mínima que a loja exige). Abaixo da mínima o aviso é vermelho e obrigatório; abaixo da
 * última, um convite discreto. O resultado fica guardado no celular: o painel pinta na hora e confere por trás.
 */
object Atualizacao {
    enum class Estado { EM_DIA, DISPONIVEL, OBRIGATORIA }

    /** Regra pura (testada): obrigatória abaixo da mínima; disponível abaixo da última. */
    fun estado(atual: Long, minimo: Long, ultima: Long): Estado = when {
        minimo > 0 && atual < minimo -> Estado.OBRIGATORIA
        ultima > atual -> Estado.DISPONIVEL
        else -> Estado.EM_DIA
    }

    private fun prefs(c: Context) = c.applicationContext.getSharedPreferences("apk-update", Context.MODE_PRIVATE)
    fun guardado(c: Context): Estado = estado(BuildConfig.VERSION_CODE.toLong(), prefs(c).getLong("minimo", 0), prefs(c).getLong("ultima", 0))
    fun versaoUltima(c: Context): String = prefs(c).getString("ultimaNome", "") ?: ""

    /** Confere no site (no máximo a cada 30 min, fora da tela principal). Devolve o estado novo. */
    fun conferir(c: Context): Estado {
        val p = prefs(c)
        if (System.currentTimeMillis() - p.getLong("conferido", 0) < 30 * 60 * 1000L) return guardado(c)
        fun ler(caminho: String): JSONObject? = runCatching {
            val con = (URL("https://tenkitermodas.com.br$caminho").openConnection() as HttpURLConnection).apply {
                connectTimeout = 8000; readTimeout = 8000; useCaches = false; instanceFollowRedirects = false
                setRequestProperty("Cache-Control", "no-cache, no-store")
            }
            try { if (con.responseCode != 200) null else JSONObject(String(AppUpdater.limited(con.inputStream, 32768), Charsets.UTF_8)) } finally { con.disconnect() }
        }.getOrNull()
        val ultima = ler("/android/latest.json"); val minimo = ler("/android/minimo.json")
        if (ultima == null && minimo == null) return guardado(c)
        val ed = p.edit()
        if (ultima != null) { val code = ultima.optLong("versionCode", 0L); if (code > 0L) { ed.putLong("ultima", code); ed.putString("ultimaNome", ultima.optString("versionName").take(20)) } }
        if (minimo != null) ed.putLong("minimo", maxOf(0L, minimo.optLong("versionCode", 0L)))
        ed.putLong("conferido", System.currentTimeMillis()).apply()
        return guardado(c)
    }
}

/** Tela própria da atualização (o painel é uma janelinha que fecha sozinha; o download precisa de uma tela que fique aberta). */
class AtualizarActivity : Activity() {
    private val escopo = MainScope()
    private val updater by lazy { AppUpdater(this, escopo) }
    private fun dp(n: Int) = (n * resources.displayMetrics.density).toInt()

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        val obrigatoria = Atualizacao.guardado(this) == Atualizacao.Estado.OBRIGATORIA
        val raiz = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; setPadding(dp(24), dp(24), dp(24), dp(24)); setBackgroundColor(Color.parseColor("#10100E")) }
        raiz.addView(TextView(this).apply {
            text = if (obrigatoria) "Atualize o app" else "Nova versão do app"; setTextColor(Color.WHITE); textSize = 22f; typeface = Typeface.DEFAULT_BOLD; gravity = Gravity.CENTER
        })
        raiz.addView(TextView(this).apply {
            text = "Você está na versão " + BuildConfig.VERSION_NAME + "." + (Atualizacao.versaoUltima(this@AtualizarActivity).takeIf { it.isNotBlank() }?.let { " A mais nova é a $it." } ?: "") +
                (if (obrigatoria) "\nEsta versão não é mais aceita pela loja: atualize para continuar recebendo comunicados e mensagens." else "")
            setTextColor(Color.parseColor("#C9C2B4")); textSize = 15f; gravity = Gravity.CENTER; setPadding(0, dp(12), 0, dp(20))
        })
        raiz.addView(TextView(this).apply {
            text = "⬇️ Baixar e instalar"; setTextColor(Color.parseColor("#0D0D0D")); textSize = 17f; typeface = Typeface.DEFAULT_BOLD; gravity = Gravity.CENTER
            minHeight = dp(52); isClickable = true; isFocusable = true
            background = android.graphics.drawable.GradientDrawable().apply { cornerRadius = dp(14).toFloat(); setColor(Color.parseColor("#E67E22")) }
            setOnClickListener { updater.check() }
        }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(52)))
        setContentView(raiz)
        updater.check()
    }
    override fun onResume() { super.onResume(); updater.onResume() }
    override fun onDestroy() { escopo.cancel(); super.onDestroy() }

    companion object {
        fun abrir(c: Context) = runCatching { c.startActivity(Intent(c, AtualizarActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
    }
}
