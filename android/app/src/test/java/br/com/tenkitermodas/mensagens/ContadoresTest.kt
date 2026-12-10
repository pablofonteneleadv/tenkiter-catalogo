package br.com.tenkitermodas.mensagens
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
/** 2.7.3: o número de Mensagens no painel do ícone conta só conversas individuais abertas com não lidas. */
@RunWith(RobolectricTestRunner::class)
class ContadoresTest {
 private fun c(grupo:Int,naoLidas:Int,encerrada:String="")=JSONObject().put("grupo",grupo).put("nao_lidas",naoLidas).put("encerrada_em",encerrada)
 @Test fun usaONumeroDoServidor(){assertEquals(4,Contadores.individuaisDoServidor(JSONObject("{\"ok\":true,\"individuais\":4,\"contagens\":{}}")));assertEquals(0,Contadores.individuaisDoServidor(JSONObject("{\"ok\":true,\"individuais\":0}")))}
 @Test fun workerAntigoOuFalhaUsaAReserva(){assertNull(Contadores.individuaisDoServidor(null));assertNull(Contadores.individuaisDoServidor(JSONObject("{\"ok\":true,\"contagens\":{}}")));assertNull(Contadores.individuaisDoServidor(JSONObject("{\"ok\":false,\"erro\":\"Sessão expirada.\"}")))}
 @Test fun reservaLocalIgnoraGruposEncerradasELidas(){
  val l=listOf(c(0,2),c(0,1),c(1,5),c(1,9),c(0,3,"2026-12-09T10:00:00Z"),c(0,0),JSONObject().put("nao_lidas",1))
  assertEquals(3,Contadores.naoLidasLocais(l))
  assertEquals(0,Contadores.naoLidasLocais(emptyList()))
 }
}
