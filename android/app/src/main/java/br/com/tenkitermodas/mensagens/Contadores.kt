package br.com.tenkitermodas.mensagens

import android.content.Context
import android.content.Intent
import androidx.core.content.pm.ShortcutInfoCompat
import androidx.core.content.pm.ShortcutManagerCompat
import androidx.core.graphics.drawable.IconCompat
import org.json.JSONObject

/**
 * 2.6.1 (fase 3 do app 2.6) — o que espera pela pessoa em cada área, no painel do ícone.
 * Mensagens (2.7.3): conversas individuais abertas com não lidas, pelo servidor (/msg/contagem); sem resposta, a cópia do celular. Esteira: o que falta fazer hoje + pedidos a conferir
 * (o mesmo resumo que a Esteira já usa, /esteira/menu?resumo=1). Postagens (2.6.3): postagens com erro esperando alguém agir
 * (contagem que a fila das Postagens já devolve, /posts). Currículos: fica sem número (a lista vem do Apps Script).
 * Regra "Sem troca ao carregar": o painel pinta na hora com o último número guardado (por pessoa) e só troca se mudou.
 */
object Contadores {
    private fun prefs(c: Context) = c.applicationContext.getSharedPreferences("contadores", Context.MODE_PRIVATE)
    private fun chave(c: Context) = "c_" + (Pessoas.ativa(c)?.owner ?: NativeRepository.get(c).store.auth()?.owner ?: "")

    private fun chaveAvisos(c: Context) = "a_" + (Pessoas.ativa(c)?.owner ?: NativeRepository.get(c).store.auth()?.owner ?: "")
    /** 2.6.7: avisos da Equipe guardados desta pessoa (pinta na hora; troca só se mudou). */
    fun avisos(c: Context): org.json.JSONArray = runCatching { org.json.JSONArray(prefs(c).getString(chaveAvisos(c), null) ?: "[]") }.getOrDefault(org.json.JSONArray())

    /** 2.6.9: tira um comunicado dos avisos guardados (confirmado agora), sem esperar a próxima consulta. */
    fun removerAviso(c: Context, id: Long) = runCatching {
        val l = avisos(c); val novo = org.json.JSONArray()
        for (i in 0 until l.length()) { val a = l.optJSONObject(i) ?: continue; if (!(a.optString("tipo") == "comunicado" && a.optLong("id") == id)) novo.put(a) }
        prefs(c).edit().putString(chaveAvisos(c), novo.toString()).commit()
    }

    /** 2.6.9: só a Equipe (comunicados e conversas). Vem PRIMEIRO e também quando chega notificação da Equipe: o painel e a
     * trava do comunicado urgente nunca esperam a Esteira ou as Postagens. Devolve o total (ou null se não deu para consultar). */
    fun atualizarEquipe(c: Context): Int? {
        val p = Pessoas.ativa(c); val auth = p?.auth ?: NativeRepository.get(c).store.auth() ?: return null
        if (!Pessoas.podeArea(p, Modulo.EQUIPE)) return null
        val j = runCatching { NativeApi().call("/equipe/contagem", auth, null, "GET") }.getOrNull() ?: return null
        if (!j.optBoolean("ok", true)) return null
        runCatching { prefs(c).edit().putString(chaveAvisos(c), (j.optJSONArray("avisos") ?: org.json.JSONArray()).toString()).commit() }
        return j.optInt("total")
    }

    fun guardados(c: Context): Map<Modulo, Int> = runCatching {
        val j = JSONObject(prefs(c).getString(chave(c), null) ?: return emptyMap())
        Modulo.values().mapNotNull { m -> j.optInt(m.id, 0).takeIf { it > 0 }?.let { m to it } }.toMap()
    }.getOrDefault(emptyMap())

    /** Consulta (fora da tela principal). Devolve os números novos e guarda. */
    fun atualizar(c: Context): Map<Modulo, Int> {
        val out = mutableMapOf<Modulo, Int>()
        val repo = NativeRepository.get(c); val nativa = repo.store.auth()
        val p = Pessoas.ativa(c)
        atualizarEquipe(c)?.let { if (it > 0) out[Modulo.EQUIPE] = it }   // 2.6.9: a Equipe primeiro (comunicados e trava do urgente)
        val auth = p?.let { NativeAuth(it.owner, it.session, it.nome) } ?: nativa
        // 2.7.3: o número de Mensagens vem do servidor (/msg/contagem → individuais): só conversas individuais abertas com não
        // lidas, como a lista "Em atendimento". Sem resposta (ou Worker antigo), conta a cópia local com a mesma regra.
        val localOk = nativa != null && repo.canReadLocal(nativa) && (p == null || p.owner == nativa.owner)
        if (auth != null && (localOk || Pessoas.podeArea(p, Modulo.MENSAGENS))) {
            val servidor = individuaisDoServidor(runCatching { NativeApi().call("/msg/contagem", auth, null, "GET") }.getOrNull())
            val naoLidas = servidor ?: if (localOk) runCatching { naoLidasLocais(repo.store.conversations()) }.getOrDefault(0) else 0
            if (naoLidas > 0) out[Modulo.MENSAGENS] = naoLidas
        }
        if (auth != null && Pessoas.podeArea(p, Modulo.ESTEIRA)) runCatching {
            val j = NativeApi().call("/esteira/menu?resumo=1", auth)
            val r = j.optJSONObject("resumoHoje")
            if (r != null) {
                val falta = maxOf(0, r.optInt("total") - r.optInt("feitas"))
                val ped = r.optJSONObject("pedidos")
                val pedidos = if (ped == null) 0 else ped.optInt("conferir") + ped.optInt("aprovar") + ped.optInt("aplicar")
                if (falta + pedidos > 0) out[Modulo.ESTEIRA] = falta + pedidos
            }
        }
        if (auth != null && p?.pode("catalogo_admin") != false) runCatching {
            val erros = NativeApi().call("/posts?limite=1", auth, null, "GET").optJSONObject("contagens")?.optInt("erro") ?: 0
            if (erros > 0) out[Modulo.POSTAGENS] = erros
        }
        val j = JSONObject(); out.forEach { (m, n) -> j.put(m.id, n) }
        runCatching { prefs(c).edit().putString(chave(c), j.toString()).apply() }
        return out
    }

    /** 2.7.3: número de Mensagens que o Worker devolve em /msg/contagem; null se a consulta falhou ou o Worker é antigo (sem o campo). */
    fun individuaisDoServidor(j: JSONObject?): Int? =
        if (j == null || !j.optBoolean("ok", false) || !j.has("individuais")) null else j.optInt("individuais", 0).coerceAtLeast(0)

    /** 2.7.3: reserva com a cópia do celular — só conversas individuais (sem grupos), não encerradas, com mensagens não lidas. */
    fun naoLidasLocais(conversas: List<JSONObject>): Int =
        conversas.count { !InboxRules.group(it) && it.optString("encerrada_em").isBlank() && it.optInt("nao_lidas") > 0 }

    // ---------- áreas mais usadas no menu de segurar o ícone ----------
    private fun usoPrefs(c: Context) = c.applicationContext.getSharedPreferences("uso-areas", Context.MODE_PRIVATE)
    fun usou(c: Context, m: Modulo) {
        val k = "u_" + (Pessoas.ativa(c)?.owner ?: "") + "_" + m.id
        runCatching { usoPrefs(c).edit().putInt(k, usoPrefs(c).getInt(k, 0) + 1).apply() }
    }

    private val icones = mapOf(Modulo.MENSAGENS to R.drawable.ic_launcher, Modulo.GESTAO to R.drawable.ic_janela_gestao, Modulo.ESTEIRA to R.drawable.ic_janela_esteira,
        Modulo.POSTAGENS to R.drawable.ic_janela_postagens, Modulo.TREINAMENTO to R.drawable.ic_janela_treinamento, Modulo.RH to R.drawable.ic_janela_rh,
        Modulo.CURRICULOS to R.drawable.ic_janela_curriculos, Modulo.PRINCIPAL to R.drawable.ic_janela_principal, Modulo.EQUIPE to R.drawable.ic_janela_equipe)

    /** Segurar o ícone: as áreas que a pessoa pode usar, as mais usadas por ela primeiro (no máximo 4). */
    fun publicarAtalhos(c: Context) = runCatching {
        val p = Pessoas.ativa(c); val dono = p?.owner ?: ""
        val ordem = listOf(Modulo.MENSAGENS, Modulo.EQUIPE, Modulo.ESTEIRA, Modulo.GESTAO, Modulo.POSTAGENS, Modulo.TREINAMENTO, Modulo.PRINCIPAL, Modulo.RH, Modulo.CURRICULOS)
        val areas = ordem.filter { Pessoas.podeArea(p, it) }
            .sortedByDescending { usoPrefs(c).getInt("u_" + dono + "_" + it.id, 0) }
            .take(minOf(4, ShortcutManagerCompat.getMaxShortcutCountPerActivity(c).coerceAtLeast(1)))
        val atalhos = areas.mapIndexed { i, m ->
            ShortcutInfoCompat.Builder(c, m.id).setShortLabel(m.rotulo).setLongLabel("Abrir " + m.rotulo).setRank(i)
                .setIcon(IconCompat.createWithResource(c, icones[m] ?: R.drawable.ic_launcher))
                .setIntent(Intent(c, m.classe).setAction(Intent.ACTION_VIEW).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)).build()
        }
        ShortcutManagerCompat.setDynamicShortcuts(c, atalhos)
    }
}
