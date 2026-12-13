package br.com.tenkitermodas.mensagens

import android.app.Application
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

/** 2.7.4 (13/12/2026): a troca de pessoa no app força a sessão nova no site; a renovação da MESMA pessoa não força. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35], application = Application::class)
class SessoesTest {
    private fun web(w: String, s: String) = """{"whatsapp":"$w","sessao":"$s"}"""
    private val lara = "88999990001"; private val talita = "88999990002"

    @Test fun siteSemSessaoRecebeASessaoDoApp() {
        assertTrue(Sessoes.deveInjetarSessaoWeb(null, web(lara, "a"), false, null))
        assertTrue(Sessoes.deveInjetarSessaoWeb("", web(lara, "a"), false, null))
        assertTrue(Sessoes.deveInjetarSessaoWeb("null", web(lara, "a"), false, lara))
    }

    @Test fun mesmaSessaoNuncaRecarrega() {
        assertFalse(Sessoes.deveInjetarSessaoWeb(web(lara, "a"), web(lara, "a"), true, lara))
    }

    @Test fun outraPessoaNoSiteForcaATrocaMesmoSemPedido() {
        assertTrue(Sessoes.deveInjetarSessaoWeb(web(lara, "a"), web(talita, "b"), false, talita))
        assertTrue("WhatsApp com 55 é a mesma pessoa só na comparação", Sessoes.deveInjetarSessaoWeb(web("55$lara", "a"), web(talita, "b"), false, "55$talita"))
    }

    @Test fun renovacaoDaMesmaPessoaNaoForca() {
        assertFalse(Sessoes.deveInjetarSessaoWeb(web(lara, "velho"), web(lara, "novo"), false, lara))
        assertFalse(Sessoes.deveInjetarSessaoWeb(web("55$lara", "velho"), web(lara, "novo"), false, lara))
    }

    @Test fun semTrocaDePessoaFazComoAntes() {
        assertFalse(Sessoes.deveInjetarSessaoWeb(web(lara, "a"), web(talita, "b"), false, null))
        assertTrue(Sessoes.deveInjetarSessaoWeb(web(lara, "a"), web(talita, "b"), true, null))
    }

    @Test fun sessaoIlegivelNoSiteComTrocaDePessoaETrocada() {
        assertTrue(Sessoes.deveInjetarSessaoWeb("{quebrado", web(lara, "a"), false, lara))
        assertFalse(Sessoes.deveInjetarSessaoWeb("{quebrado", web(lara, "a"), false, null))
    }

    @Test fun donoMudouSoQuandoOWhatsAppMuda() {
        assertTrue(Sessoes.donoMudou(lara, talita))
        assertTrue("ninguém usando também é troca", Sessoes.donoMudou(lara, ""))
        assertTrue(Sessoes.donoMudou("", lara))
        assertFalse(Sessoes.donoMudou(lara, lara))
        assertFalse(Sessoes.donoMudou("55$lara", lara))
        assertFalse("página ainda sem dono conhecido: ela se alinha sozinha ao carregar", Sessoes.donoMudou(null, lara))
    }
}
