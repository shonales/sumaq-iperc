package pe.sumaq.iperc;

import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
import android.net.Uri;
import android.webkit.*;
import android.widget.Toast;
import android.view.View;
import java.io.*;
import java.util.Locale;
import android.util.Base64;

public final class MainActivity extends Activity {
    private static final String HOST="appassets.androidplatform.net";
    private WebView web;
    private byte[] pending;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        web=new WebView(this);
        web.setBackgroundColor(0xfff5f8fa);
        android.widget.FrameLayout container = new android.widget.FrameLayout(this);
        container.setBackgroundColor(0xffffffff);
        container.addView(web);
        setContentView(container);
        container.setOnApplyWindowInsetsListener((v,insets)->{
            v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());
            return insets.consumeSystemWindowInsets();
        });
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        container.requestApplyInsets();
        WebSettings s=web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportMultipleWindows(false);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req){
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest req){
                Uri url=req.getUrl();
                if("https".equals(url.getScheme()) && "ifchtakomegdcbagjexp.supabase.co".equals(url.getHost())&&!req.isForMainFrame())return null;
                if("https".equals(url.getScheme()) && HOST.equals(url.getHost())){
                    String path=url.getPath();
                    if(path!=null&&path.matches("/(assets/)?[a-zA-Z0-9_\\-.]+")&&!path.contains("..")){
                        String file=path.substring(1);
                        String mime=MimeTypeMap.getSingleton().getMimeTypeFromExtension(file.substring(file.lastIndexOf('.')+1).toLowerCase(Locale.ROOT));
                        if(file.endsWith(".js"))mime="application/javascript";
                        if(file.endsWith(".woff2"))mime="font/woff2";
                        if(file.endsWith(".css"))mime="text/css";
                        try{
                            return new WebResourceResponse(mime,"UTF-8",getAssets().open(file));
                        }catch(IOException ignored){}
                    }
                }
                return new WebResourceResponse("text/plain","UTF-8",null);
            }
        });
        web.addJavascriptInterface(new Bridge(),"Android");
        web.loadUrl("https://"+HOST+"/index.html");
    }
    final class Bridge {
        @JavascriptInterface public void exit(){runOnUiThread(()->finish());}
        @JavascriptInterface public void save(String name,String data){
            if(name==null||data==null||!name.matches("[A-Za-z0-9-]+\\.(pdf|xlsx)")||data.length()>40000000)return;
            runOnUiThread(()->{
                if(pending!=null)return;
                try{
                    pending=Base64.decode(data,Base64.DEFAULT);
                    Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    i.setType(name.endsWith(".pdf")?"application/pdf":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
                    i.putExtra(Intent.EXTRA_TITLE,name);
                    startActivityForResult(i,2);
                }catch(Exception e){pending=null;message("No se puede iniciar la descarga.");}
            });
        }
    }
    private void message(String t){Toast.makeText(this,t,Toast.LENGTH_LONG).show();}
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(request!=2)return;
        byte[] bytes=pending;
        pending=null;
        if(result==RESULT_OK&&bytes!=null&&data!=null&&data.getData()!=null){
            try(OutputStream out=getContentResolver().openOutputStream(data.getData())){
                out.write(bytes);
                message("Archivo guardado.");
            }catch(Exception e){message("No se pudo guardar el archivo.");}
        }
    }
    @Override public void onBackPressed(){web.evaluateJavascript("window.dispatchEvent(new Event('sumaq-back'))",null);}
    @Override public void onDestroy(){web.destroy();super.onDestroy();}
}
