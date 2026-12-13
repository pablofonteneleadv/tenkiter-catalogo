package br.com.tenkitermodas.mensagens

/**
 * 2.6.9 (auditoria de 30/11/2026): o código da sessão só é trocado quando o atual está perto de vencer.
 * O Apps Script devolvia um código novo a cada conferência; trocar à toa fazia o servidor das Mensagens/Equipe perder o que
 * já tinha conferido (lentidão) e o app reconferir o acesso. Mesma regra do site (common.js, sessaoPrecisaTrocar).
 */
object Sessoes {
    private const val SETE_DIAS_MS = 7L * 24 * 3600 * 1000

    /** Dias que faltam para um tk3 vencer; -1 se não for tk3 válido. */
    fun diasRestantes(tok: String?, agora: Long = System.currentTimeMillis()): Double {
        val p = (tok ?: "").split('.')
        if (p.size != 4 || p[0] != "tk3" || !(p[2].length == 10 && p[2].all { it.isDigit() })) return -1.0
        return (p[2].toLong() * 1000 - agora) / 86_400_000.0
    }

    /** Qual código guardar depois de uma conferência que deu certo. */
    fun estavel(atual: String, nova: String?, agora: Long = System.currentTimeMillis()): String {
        if (nova.isNullOrBlank() || nova == atual) return atual
        val p = atual.split('.')
        val ainda = p.size == 4 && p[0] == "tk3" && (p[2].length == 10 && p[2].all { it.isDigit() }) && p[2].toLong() * 1000 - agora >= SETE_DIAS_MS
        return if (ainda) atual else nova
    }

    /** WhatsApp só com números e sem o 55 do país (mesma regra do site, normalizarWhats). */
    fun whats(v: String?): String {
        val d = (v ?: "").filter { it.isDigit() }
        return if (d.length >= 12 && d.startsWith("55")) d.substring(2) else d
    }

    /** Dono da sessão guardada no site (tm_session = {"whatsapp","sessao"}); "" se não houver ou não der para ler. */
    fun donoDaSessaoWeb(json: String?): String =
        runCatching { whats(org.json.JSONObject(json ?: return "").optString("whatsapp")) }.getOrDefault("")

    /**
     * 2.7.4 (13/12/2026): trocou a pessoa do celular? Só quando o DONO muda (nunca na renovação do código da mesma pessoa).
     * anterior = null: ainda não se sabe quem a página mostra (ela vai se alinhar sozinha ao carregar, common.js).
     */
    fun donoMudou(anterior: String?, novo: String?): Boolean = anterior != null && whats(anterior) != whats(novo)

    /**
     * Decide se o app grava a sessão dele no site (tm_session) e recarrega a página.
     * atual = o que o site tem guardado; nova = sessão do app; forcar = login novo ou troca de pessoa nesta tela;
     * donoApp = WhatsApp de quem está usando o celular (só com troca de pessoa ligada), ou null.
     * Mesma pessoa com outro código (renovação): não força (o site renova sozinho). Outra pessoa: força.
     */
    fun deveInjetarSessaoWeb(atual: String?, nova: String, forcar: Boolean, donoApp: String?): Boolean {
        if (atual.isNullOrBlank() || atual == "null") return true
        if (atual == nova) return false
        if (forcar) return true
        if (donoApp.isNullOrBlank()) return false
        return donoDaSessaoWeb(atual) != whats(donoApp)
    }
}
