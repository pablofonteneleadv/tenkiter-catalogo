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
}
