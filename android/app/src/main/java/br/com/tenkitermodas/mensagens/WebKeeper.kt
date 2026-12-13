package br.com.tenkitermodas.mensagens
import android.content.Context
import android.content.MutableContextWrapper
import android.os.Handler
import android.os.Looper
import android.webkit.JavascriptInterface
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import org.json.JSONObject
/**
 * Mantém a tela Mensagens carregada enquanto o processo vive. Quando o Android acorda o app sem tela
 * (aviso que chegou, sincronização em segundo plano), a página já é aberta escondida; ao tocar no aviso
 * ou no ícone, ela aparece pronta, sem passar pelo carregamento inicial.
 */
object WebKeeper {
    const val HOME="https://tenkitermodas.com.br/admin.html?app=mensagens"
    var web:WebView?=null
    var context:MutableContextWrapper?=null
    @Volatile var attached=false
    @Volatile var remoteVisible=false
    private val handler=Handler(Looper.getMainLooper())
    // pauseTimers vale para TODAS as páginas do app: só pausa quando nenhuma janela do site (Gestão, Esteira…) está na frente.
    private val pause=Runnable{if(!attached&&JanelasVisiveis.quantas==0)web?.pauseTimers()}
    @Volatile var podePuxar=true
    /** 2.7.4: WhatsApp de quem a página guardada mostra (null = ainda não se sabe) e se a tela Mensagens está viva (ela cuida da troca). */
    @Volatile var donoWeb:String?=null
    @Volatile var telaMensagens=false
    private var ouvindoTroca=false
    private val trocaPessoa=object:android.content.BroadcastReceiver(){override fun onReceive(c:Context?,i:android.content.Intent?){val app=c?.applicationContext?:return;if(!telaMensagens)aplicarTroca(app)}}
    /** Ações pedidas pelo menu do site (Atualizar app, Permissões do app); a tela aberta no momento responde. */
    @Volatile var actions:((String)->Unit)?=null
    @Volatile var download:((Long,String)->Unit)?=null
    private val bridge=object{
        @JavascriptInterface fun baixarArquivo(id:Long,nome:String){handler.post{download?.invoke(id,nome)}}
        @JavascriptInterface fun audioNativo()=true
        @JavascriptInterface fun lista(){handler.post{if(ReceivedFiles.trusted(web?.url))actions?.invoke("lista")}}
        @JavascriptInterface fun atualizar(){handler.post{actions?.invoke("atualizar")}}
        @JavascriptInterface fun permissoes(){handler.post{actions?.invoke("permissoes")}}
        @JavascriptInterface fun avisos(){handler.post{if(ReceivedFiles.trusted(web?.url))actions?.invoke("avisos")}}
        @JavascriptInterface fun diagnostico():String {
            val c=context?.applicationContext?:return "{}"
            return JSONObject().put("versao",BuildConfig.VERSION_NAME)
                .put("notificacoes",SetupGate.notificationsOk(c)).put("bateria",SetupGate.batteryOk(c))
                .put("camera",c.checkSelfPermission(android.Manifest.permission.CAMERA)==android.content.pm.PackageManager.PERMISSION_GRANTED)
                .put("microfone",c.checkSelfPermission(android.Manifest.permission.RECORD_AUDIO)==android.content.pm.PackageManager.PERMISSION_GRANTED).toString()
        }
        @JavascriptInterface fun visualLista(conta:String):String=runCatching{val c=context?.applicationContext?:return "";if(NativeRepository.get(c).store.auth()?.owner!=conta)return "";c.getSharedPreferences("mensagens-visual",0).getString("visual_"+conta,"dividida")?:"dividida"}.getOrDefault("")
        @JavascriptInterface fun salvarVisualLista(conta:String,visual:String){if(visual !in listOf("dividida","continua"))return;val c=context?.applicationContext?:return;runCatching{if(ReceivedFiles.trusted(web?.url)&&NativeRepository.get(c).store.auth()?.owner==conta)c.getSharedPreferences("mensagens-visual",0).edit().putString("visual_"+conta,visual).apply()}}
        @JavascriptInterface fun telaMensagensVisivel()=attached&&remoteVisible
        @JavascriptInterface fun versao()=BuildConfig.VERSION_NAME
        /** App com janelas (2.5.0): a barra do site abre a janela de cada área; Mensagens continua nesta tela. */
        @JavascriptInterface fun abrirModulo(endereco:String?):Boolean{val m=Modulo.paraUrl(endereco)?:return false;if(m==Modulo.MENSAGENS)return false;val c=context?.applicationContext?:return false;handler.post{Modulo.abrir(c,m,endereco,Origem(Modulo.MENSAGENS,"Mensagens"))};return true}
        @JavascriptInterface fun sairConta(){handler.post{val c=context?.applicationContext?:return@post;if(ReceivedFiles.trusted(web?.url))ContaApp.sair(c)}}
        @JavascriptInterface fun podeAtualizar(v:Boolean){podePuxar=v}
        /** 2.6.0: troca de pessoa no celular (ver Pessoas.kt e common.js). */
        @JavascriptInterface fun pessoaAtiva():String=runCatching{val c=context?.applicationContext?:return "";Pessoas.paraSite(c)}.getOrDefault("")
        @JavascriptInterface fun pessoaVista(dados:String?){handler.post{val c=context?.applicationContext?:return@post;if(ReceivedFiles.trusted(web?.url))Pessoas.vistaDoSite(c,dados)}}
        @JavascriptInterface fun trocarPessoa(){handler.post{val c=context?.applicationContext?:return@post;if(ReceivedFiles.trusted(web?.url))PessoasActivity.abrir(c)}}
        /** Clipe do Mensageiro: o próximo seletor de fotos/vídeos (em até 5 s) abre a gaveta nativa estilo WhatsApp. */
        @JavascriptInterface fun gavetaAnexo(opcoes:String?):Boolean{AttachRequest.set(android.os.SystemClock.elapsedRealtime(),(opcoes?:"{}").take(1000));return true}
    }
    fun configure(w:WebView){
        w.addJavascriptInterface(bridge,"TKAndroid");ouvirTroca(w.context.applicationContext)
        w.settings.apply{javaScriptEnabled=true;domStorageEnabled=true;allowFileAccess=false;allowContentAccess=true;javaScriptCanOpenWindowsAutomatically=false;setSupportMultipleWindows(true);mediaPlaybackRequiresUserGesture=true;mixedContentMode=WebSettings.MIXED_CONTENT_NEVER_ALLOW;cacheMode=WebSettings.LOAD_DEFAULT
            if(!userAgentString.contains("TenkiterAndroid"))userAgentString+=" TenkiterAndroid/2.1"}
        if(androidx.webkit.WebViewFeature.isFeatureSupported(androidx.webkit.WebViewFeature.DOCUMENT_START_SCRIPT))runCatching{androidx.webkit.WebViewCompat.addDocumentStartJavaScript(w,SCRIPT_PUXAR,setOf(Modulo.SITE))}
    }
    /** Abre a página escondida, uma vez por processo, só para quem já entrou no app. */
    fun preload(app:Context){
        handler.post{
            if(web!=null)return@post
            val auth=runCatching{NativeRepository.get(app).store.auth()}.getOrNull()?:return@post
            runCatching{
                val c=MutableContextWrapper(app.applicationContext);val w=WebView(c);configure(w)
                w.webViewClient=object:WebViewClient(){override fun onPageFinished(v:WebView,url:String){
                    if(Pessoas.gerenciado(app)){if(ReceivedFiles.trusted(url))paginaCarregada(app);handler.removeCallbacks(pause);handler.postDelayed(pause,45000);return}   // 2.6.0: quem está usando é o app que diz (common.js)
                    val json=JSONObject().put("whatsapp",auth.owner).put("sessao",auth.session).toString()
                    v.evaluateJavascript("(function(){if(localStorage.getItem('tm_session'))return;localStorage.setItem('tm_session',${JSONObject.quote(json)});location.reload()})()",null)
                    handler.removeCallbacks(pause);handler.postDelayed(pause,45000)
                }}
                context=c;web=w;w.loadUrl(HOME)
            }
        }
    }
    /** 2.7.4: ouve a troca de pessoa uma vez por processo (a página guardada também precisa trocar com a tela Mensagens fechada). */
    private fun ouvirTroca(app:Context){if(ouvindoTroca)return;ouvindoTroca=true;runCatching{androidx.core.content.ContextCompat.registerReceiver(app,trocaPessoa,android.content.IntentFilter(Pessoas.MUDOU),androidx.core.content.ContextCompat.RECEIVER_NOT_EXPORTED)}.onFailure{ouvindoTroca=false}}
    /** A página terminou de carregar: o site já se alinhou a quem está usando o celular (common.js, pessoaAtiva). */
    fun paginaCarregada(app:Context){donoWeb=runCatching{if(Pessoas.gerenciado(app))Pessoas.ativa(app)?.owner.orEmpty() else null}.getOrNull()}
    /**
     * 2.7.4 (13/12/2026): trocou a pessoa do celular. Se a página guardada mostra OUTRA pessoa, grava já a sessão de quem está usando
     * (tm_session) e recarrega uma vez; ninguém usando = só recarrega (o site limpa). Mesma pessoa (renovação, acesso conferido): nada.
     * true = recarregou. Sem laço: ao terminar de carregar, donoWeb passa a ser a pessoa nova.
     */
    fun aplicarTroca(app:Context):Boolean{
        val w=web?:return false;if(!ReceivedFiles.trusted(w.url))return false
        if(!runCatching{Pessoas.gerenciado(app)}.getOrDefault(false))return false
        val p=runCatching{Pessoas.ativa(app)}.getOrNull()
        val novo=p?.owner.orEmpty();if(!Sessoes.donoMudou(donoWeb,novo))return false
        donoWeb=novo
        val gravar=if(p!=null&&p.session.isNotBlank())"localStorage.setItem('tm_session',"+JSONObject.quote(JSONObject().put("whatsapp",p.owner).put("sessao",p.session).toString())+");" else ""
        w.resumeTimers();w.evaluateJavascript("(function(){try{"+gravar+"}catch(e){}location.reload()})()",null)
        handler.removeCallbacks(pause);if(!attached)handler.postDelayed(pause,45000)   // escondida: recarrega já e volta a descansar depois
        return true
    }
    /** A tela do app voltou: a página volta a atualizar sozinha. */
    fun refresh(){handler.post{if(attached)web?.evaluateJavascript("window.TKMensagensApp && window.TKMensagensApp.atualizar()",null)}}
    fun attach(){attached=true;handler.removeCallbacks(pause);web?.resumeTimers();web?.evaluateJavascript("window.dispatchEvent(new Event('tk:app-visibilidade'))",null);refresh()}
    /** O app saiu da tela: depois de um tempo a página para de consultar o servidor, mas continua carregada. */
    fun detach(){attached=false;handler.removeCallbacks(pause);handler.postDelayed(pause,120000)}
}
