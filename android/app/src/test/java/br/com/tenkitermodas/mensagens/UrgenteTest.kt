package br.com.tenkitermodas.mensagens

import android.app.Application
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

/** 2.6.9 — comunicado URGENTE trava o app até confirmar; IMPORTANTE só destaca. Sessão só troca perto de vencer. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35], application = Application::class)
class UrgenteTest {
    private fun aviso(id: Long, urgente: Boolean = false, importante: Boolean = false, duvida: Boolean = false, tipo: String = "comunicado") =
        JSONObject().put("tipo", tipo).put("id", id).put("titulo", "T$id").put("urgente", urgente).put("importante", importante || urgente).put("duvida", duvida)

    @Test fun urgenteNaoConfirmadoTrava() {
        val l = JSONArray().put(aviso(3, importante = true)).put(aviso(7, urgente = true))
        assertEquals(7L, Urgente.pendente(l)?.optLong("id"))
    }

    @Test fun importanteNaoTrava() {
        assertNull(Urgente.pendente(JSONArray().put(aviso(3, importante = true)).put(aviso(4))))
    }

    @Test fun quemJaPerguntouNaoFicaTravado() {
        assertNull(Urgente.pendente(JSONArray().put(aviso(7, urgente = true, duvida = true))))
    }

    @Test fun conversaNovaNuncaTrava() {
        assertNull(Urgente.pendente(JSONArray().put(JSONObject().put("tipo", "mensagem").put("sala", "geral").put("urgente", true))))
    }

    @Test fun soAEquipeNoComunicadoPassaPelaTrava() {
        assertFalse(Urgente.bloqueia(Modulo.EQUIPE, Modulo.EQUIPE.url + "?comunicado=7&duvida=1"))
        assertTrue(Urgente.bloqueia(Modulo.EQUIPE, null))
        assertTrue(Urgente.bloqueia(Modulo.MENSAGENS, null))
        assertTrue(Urgente.bloqueia(Modulo.ESTEIRA, Modulo.ESTEIRA.url))
    }

    @Test fun sessaoSoTrocaPertoDeVencer() {
        val agora = 1_800_000_000_000L
        fun tk3(dias: Int) = "tk3.88999990001." + (agora / 1000 + dias * 86400L) + "." + "a".repeat(64)
        val atual = tk3(20)
        assertEquals("com 20 dias o código fica", atual, Sessoes.estavel(atual, tk3(30), agora))
        val velho = tk3(3); val novo = tk3(30)
        assertEquals("com 3 dias renova", novo, Sessoes.estavel(velho, novo, agora))
        assertEquals("resposta sem código não apaga", atual, Sessoes.estavel(atual, "", agora))
        assertEquals("tk2 antigo migra", novo, Sessoes.estavel("tk2.88999990001.abc", novo, agora))
        assertTrue(Sessoes.diasRestantes(tk3(10), agora) in 9.9..10.1)
        assertEquals(-1.0, Sessoes.diasRestantes("tk2.x.y", agora), 0.0)
    }
}

/** 2.7.0 — aviso de atualização no painel: obrigatória abaixo da mínima, convite abaixo da última. */
class AtualizacaoTest {
    @org.junit.Test fun regra() {
        org.junit.Assert.assertEquals(Atualizacao.Estado.OBRIGATORIA, Atualizacao.estado(46, 47, 48))
        org.junit.Assert.assertEquals(Atualizacao.Estado.DISPONIVEL, Atualizacao.estado(47, 47, 48))
        org.junit.Assert.assertEquals(Atualizacao.Estado.EM_DIA, Atualizacao.estado(48, 47, 48))
        org.junit.Assert.assertEquals("sem manifesto (0) nunca obriga", Atualizacao.Estado.EM_DIA, Atualizacao.estado(48, 0, 0))
        org.junit.Assert.assertEquals("versão de teste mais nova que a publicada", Atualizacao.Estado.EM_DIA, Atualizacao.estado(50, 47, 48))
    }
}
