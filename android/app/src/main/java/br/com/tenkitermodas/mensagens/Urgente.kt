package br.com.tenkitermodas.mensagens

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.view.Gravity
import android.view.ViewGroup
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import org.json.JSONArray
import org.json.JSONObject

/**
 * 2.6.9 (decisão do Pablo, 30/11/2026): comunicado URGENTE trava o app até a pessoa confirmar que leu.
 * O aviso já vem guardado no celular (contagem da Equipe, renovada também quando chega a notificação), então a trava
 * aparece na hora, sem esperar o servidor. Quem registrou uma dúvida sobre o comunicado não fica travado (a gestão responde).
 * Comunicado IMPORTANTE não trava: fica em destaque no painel.
 */
object Urgente {
    /** O primeiro comunicado urgente ainda não confirmado (e sem dúvida registrada) entre os avisos guardados. */
    fun pendente(avisos: JSONArray): JSONObject? {
        for (i in 0 until avisos.length()) {
            val a = avisos.optJSONObject(i) ?: continue
            if (a.optString("tipo") == "comunicado" && a.optBoolean("urgente") && !a.optBoolean("duvida") && a.optLong("id") > 0) return a
        }
        return null
    }
    fun pendente(c: Context): JSONObject? = pendente(Contadores.avisos(c))

    /** Abrir a Equipe direto num comunicado (para perguntar) passa; qualquer outra área espera a confirmação. */
    fun bloqueia(m: Modulo, endereco: String?): Boolean = !(m == Modulo.EQUIPE && endereco?.contains("comunicado=") == true)
}

class UrgenteActivity : Activity() {
    companion object {
        private const val EXTRA_MODULO = "br.com.tenkitermodas.mensagens.URGENTE_MODULO"
        private const val EXTRA_URL = "br.com.tenkitermodas.mensagens.URGENTE_URL"
        private const val EXTRA_PAINEL = "br.com.tenkitermodas.mensagens.URGENTE_PAINEL"
        /** [painel] = veio do toque no ícone: depois de liberar, o painel de áreas abre de novo. */
        fun abrir(c: Context, destino: Modulo? = null, endereco: String? = null, painel: Boolean = false) {
            val i = Intent(c, UrgenteActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
            destino?.let { i.putExtra(EXTRA_MODULO, it.id) }; endereco?.let { i.putExtra(EXTRA_URL, it) }; if (painel) i.putExtra(EXTRA_PAINEL, true)
            runCatching { c.startActivity(i) }
        }
    }

    private fun dp(n: Int) = (n * resources.displayMetrics.density).toInt()
    private var aviso: JSONObject? = null
    private lateinit var confirmar: TextView

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        val a = Urgente.pendente(this) ?: run { continuar(); return }
        aviso = a
        val raiz = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setBackgroundColor(Color.parseColor("#10100E")) }
        raiz.addView(TextView(this).apply {
            text = "🚨 COMUNICADO URGENTE"; setTextColor(Color.WHITE); textSize = 18f; typeface = Typeface.DEFAULT_BOLD; gravity = Gravity.CENTER
            setPadding(dp(16), dp(18), dp(16), dp(18)); setBackgroundColor(Color.parseColor("#C62828"))
        }, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))
        val corpo = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(20), dp(18), dp(20), dp(18)) }
        val quando = a.optString("em").let { iso -> runCatching { java.text.SimpleDateFormat("dd/MM 'às' HH:mm", java.util.Locale("pt", "BR")).format(java.util.Date.from(java.time.Instant.parse(iso))) }.getOrDefault("") }
        corpo.addView(TextView(this).apply { text = "Da gestão · " + a.optString("autor", "Gestão") + (if (quando.isNotBlank()) " · $quando" else ""); setTextColor(Color.parseColor("#C9C2B4")); textSize = 13f })
        corpo.addView(TextView(this).apply { text = a.optString("titulo"); setTextColor(Color.WHITE); textSize = 22f; typeface = Typeface.DEFAULT_BOLD; setPadding(0, dp(8), 0, dp(10)) })
        corpo.addView(TextView(this).apply { text = a.optString("texto"); setTextColor(Color.WHITE); textSize = 17f; setLineSpacing(0f, 1.25f); setTextIsSelectable(true) })
        val rolar = ScrollView(this).apply { addView(corpo) }
        raiz.addView(rolar, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))
        val base = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(16), dp(10), dp(16), dp(18)) }
        base.addView(TextView(this).apply { text = "Para continuar usando o app, confirme que leu. Se ficou alguma dúvida, pergunte à gestão."; setTextColor(Color.parseColor("#C9C2B4")); textSize = 13f; setPadding(0, 0, 0, dp(10)) })
        confirmar = botao("✔ Li e entendi", "#E67E22", "#0D0D0D") { confirmarLeitura() }
        base.addView(confirmar, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(52)).apply { bottomMargin = dp(10) })
        base.addView(botao("Tenho uma dúvida", "#2B2A27", "#FFFFFF") {
            Modulo.abrir(this, Modulo.EQUIPE, Modulo.EQUIPE.url + "?comunicado=" + a.optLong("id") + "&duvida=1"); finish()
        }, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(52)))
        raiz.addView(base)
        setContentView(raiz)
        // Confere por trás se o aviso guardado ainda vale (excluído, rebaixado ou confirmado em outro celular libera na hora).
        val app = applicationContext
        Thread { runCatching { Contadores.atualizarEquipe(app) }; runOnUiThread { if (!isFinishing && Urgente.pendente(this)?.optLong("id") != a.optLong("id")) continuar() } }.start()
    }

    private fun botao(txt: String, fundo: String, cor: String, acao: () -> Unit) = TextView(this).apply {
        text = txt; setTextColor(Color.parseColor(cor)); textSize = 17f; typeface = Typeface.DEFAULT_BOLD; gravity = Gravity.CENTER
        isClickable = true; isFocusable = true; contentDescription = txt
        background = GradientDrawable().apply { cornerRadius = dp(14).toFloat(); setColor(Color.parseColor(fundo)) }
        setOnClickListener { acao() }
    }

    private fun confirmarLeitura() {
        val a = aviso ?: return; val id = a.optLong("id")
        confirmar.isEnabled = false; confirmar.text = "Confirmando…"
        val app = applicationContext
        Thread {
            val auth = Pessoas.ativa(app)?.auth ?: NativeRepository.get(app).store.auth()
            // 404 = o comunicado foi excluído; 409 = já existe dúvida aberta sobre ele. Nos dois casos a trava não vale mais.
            val ok = auth != null && try { NativeApi().call("/equipe/lido", auth, JSONObject().put("comunicado", id).put("entendimento", true), "POST").optBoolean("ok") }
                catch (e: ApiFailure) { e.code == 404 || e.code == 409 } catch (_: Exception) { false }
            runOnUiThread {
                if (isFinishing) return@runOnUiThread
                if (ok) { Contadores.removerAviso(app, id); Toast.makeText(this, "Leitura confirmada.", Toast.LENGTH_SHORT).show(); continuar() }
                else { confirmar.isEnabled = true; confirmar.text = "✔ Li e entendi"; Toast.makeText(this, "Não consegui confirmar agora. Confira a internet e toque de novo.", Toast.LENGTH_LONG).show() }
            }
        }.start()
    }

    /** Depois de confirmar: outro urgente pendente aparece em seguida; senão segue para onde a pessoa ia (ou fecha). */
    private fun continuar() {
        if (Urgente.pendente(this) != null) { recreate(); return }
        val destino = intent.getStringExtra(EXTRA_MODULO)?.let { id -> Modulo.values().firstOrNull { it.id == id } }
        if (destino != null) Modulo.abrir(this, destino, intent.getStringExtra(EXTRA_URL))
        else if (intent.getBooleanExtra(EXTRA_PAINEL, false)) runCatching { startActivity(Intent(this, AtalhosActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
        finish()
    }

    @Deprecated("Voltar não sai da leitura obrigatória")
    override fun onBackPressed() { Toast.makeText(this, "Confirme a leitura para continuar.", Toast.LENGTH_SHORT).show() }
}
