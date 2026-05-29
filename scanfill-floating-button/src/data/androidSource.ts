import { AndroidCodeFile } from "../types";

export const androidCodeFiles: AndroidCodeFile[] = [
  {
    name: "FloatingButtonService.kt",
    language: "kotlin",
    path: "app/src/main/java/com/exemplo/leitorflutuante/FloatingButtonService.kt",
    description: "Serviço em segundo plano responsável por desenhar o botão flutuante sobre outras telas, gerenciar o arrasto (drag and drop) e disparar a câmera.",
    code: `package com.exemplo.leitorflutuante

import android.app.Service
import android.content.Context
import android.content.Intent
import android.graphics.PixelFormat
import android.os.Build
import android.os.IBinder
import android.view.Gravity
import android.view.LayoutInflater
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.ImageView
import android.widget.Toast
import kotlin.math.abs

class FloatingButtonService : Service() {

    private lateinit var windowManager: WindowManager
    private lateinit var floatingView: View
    private lateinit var params: WindowManager.LayoutParams

    override fun onBind(intent: Intent?): IBinder? {
        return null
    }

    override fun onCreate() {
        super.onCreate()
        
        windowManager = getSystemService(Context.WINDOW_SERVICE) as WindowManager
        
        // Infla o layout do botão flutuante (um contêiner com ImageView)
        floatingView = LayoutInflater.from(this).inflate(R.layout.layout_floating_button, null)

        // Configura as especificações de janela para desenhar acima de outros apps
        val layoutType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        } else {
            @Suppress("DEPRECATION")
            WindowManager.LayoutParams.TYPE_PHONE
        }

        params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            layoutType,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
            PixelFormat.TRANSLUCENT
        )

        // Posição inicial na tela (canto direito do usuário)
        params.gravity = Gravity.TOP or Gravity.START
        params.x = 100
        params.y = 500

        // Adiciona a view no WindowManager
        windowManager.addView(floatingView, params)

        val btnIcon = floatingView.findViewById<ImageView>(R.id.btn_float_icon)

        // Implementa a lógica de arrastar (permanecer segurado) e também o clique simples
        btnIcon.setOnTouchListener(object : View.OnTouchListener {
            private var initialX = 0
            private var initialY = 0
            private var initialTouchX = 0f
            private var initialTouchY = 0f
            private var startTime = 0L
            private val CLICK_ACTION_THRESHOLD = 200 // Milissegundos máximos para diferenciar clique de arrasto

            override fun onTouch(v: View?, event: MotionEvent): Boolean {
                when (event.action) {
                    MotionEvent.ACTION_DOWN -> {
                        initialX = params.x
                        initialY = params.y
                        initialTouchX = event.rawX
                        initialTouchY = event.rawY
                        startTime = System.currentTimeMillis()
                        return true
                    }
                    MotionEvent.ACTION_MOVE -> {
                        // Calcula o deslocamento do arrasto
                        params.x = initialX + (event.rawX - initialTouchX).toInt()
                        params.y = initialY + (event.rawY - initialTouchY).toInt()
                        
                        // Atualiza a posição do botão flutuante na tela
                        windowManager.updateViewLayout(floatingView, params)
                        return true
                    }
                    MotionEvent.ACTION_UP -> {
                        val duration = System.currentTimeMillis() - startTime
                        val moveX = abs(event.rawX - initialTouchX)
                        val moveY = abs(event.rawY - initialTouchY)
                        
                        // Se não moveu muito e foi rápido, trata como clique para abrir a câmera
                        if (duration < CLICK_ACTION_THRESHOLD && moveX < 10 && moveY < 10) {
                            openBarcodeScanner()
                        }
                        return true
                    }
                }
                return false
            }
        })
    }

    private fun openBarcodeScanner() {
        // Dispara a câmera para escaneamento
        val intent = Intent(this, ScannerActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        startActivity(intent)
    }

    override fun onDestroy() {
        super.onDestroy()
        if (::floatingView.isInitialized) {
            windowManager.removeView(floatingView)
        }
    }
}`
  },
  {
    name: "ScannerActivity.kt",
    language: "kotlin",
    path: "app/src/main/java/com/exemplo/leitorflutuante/ScannerActivity.kt",
    description: "Activity translúcida ou compacta que abre a Câmera utilizando Google CameraX e ML Kit para escanear instantaneamente códigos de barra sem interromper a experiência do usuário.",
    code: `package com.exemplo.leitorflutuante

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.os.Bundle
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.camera.core.*
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import com.google.mlkit.vision.barcode.BarcodeScanner
import com.google.mlkit.vision.barcode.BarcodeScanning
import com.google.mlkit.vision.common.InputImage
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

class ScannerActivity : AppCompatActivity() {

    private lateinit var previewView: PreviewView
    private lateinit var cameraExecutor: ExecutorService
    private lateinit var barcodeScanner: BarcodeScanner

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_scanner)

        previewView = findViewById(R.id.camera_preview)
        cameraExecutor = Executors.newSingleThreadExecutor()
        barcodeScanner = BarcodeScanning.getClient()

        startCamera()
    }

    private fun startCamera() {
        val cameraProviderFuture = ProcessCameraProvider.getInstance(this)

        cameraProviderFuture.addListener({
            val cameraProvider = cameraProviderFuture.get()

            // Configura o Preview da Câmera
            val preview = Preview.Builder().build().also {
                it.setSurfaceProvider(previewView.surfaceProvider)
            }

            // Configura o analisador de quadros em tempo real
            val imageAnalyzer = ImageAnalysis.Builder()
                .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
                .build()
                .also { analysis ->
                    analysis.setAnalyzer(cameraExecutor) { imageProxy ->
                        processImageProxy(imageProxy)
                    }
                }

            val cameraSelector = CameraSelector.DEFAULT_BACK_CAMERA

            try {
                cameraProvider.unbindAll()
                cameraProvider.bindToLifecycle(this, cameraSelector, preview, imageAnalyzer)
            } catch (exc: Exception) {
                Toast.makeText(this, "Erro ao iniciar câmera: " + exc.message, Toast.LENGTH_SHORT).show()
                finish()
            }

        }, ContextCompat.getMainExecutor(this))
    }

    @OptIn(ExperimentalGetImage::class)
    private fun processImageProxy(imageProxy: ImageProxy) {
        val mediaImage = imageProxy.image
        if (mediaImage != null) {
            val image = InputImage.fromMediaImage(mediaImage, imageProxy.imageInfo.rotationDegrees)
            
            barcodeScanner.process(image)
                .addOnSuccessListener { barcodes ->
                    for (barcode in barcodes) {
                        val rawValue = barcode.rawValue
                        if (rawValue != null) {
                            // Encontrou o código de barras!
                            fillAndFinish(rawValue)
                            break
                        }
                    }
                }
                .addOnFailureListener {
                    // Trata falhas de escaneamento em silêncio
                }
                .addOnCompleteListener {
                    imageProxy.close()
                }
        } else {
            imageProxy.close()
        }
    }

    private fun fillAndFinish(code: String) {
        // Envia o código de barras lido para a Área de Transferência (Clipboard)
        val clipboard = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        val clip = ClipData.newPlainText("Código de Barras Escaneado", code)
        clipboard.setPrimaryClip(clip)

        // Se você habilitar um serviço de acessibilidade, você pode digitar esse código direto na view ativa.
        // O método mais compatível sobre qualquer app é a Cópia Rápida mais notificação, que permite colar no teclado.
        Toast.makeText(this, "Código Copiado: $code\\nToque no campo e cole!", Toast.LENGTH_LONG).show()
        
        finish()
    }

    override fun onDestroy() {
        super.onDestroy()
        cameraExecutor.shutdown()
    }
}`
  },
  {
    name: "MainActivity.kt",
    language: "kotlin",
    path: "app/src/main/java/com/exemplo/leitorflutuante/MainActivity.kt",
    description: "Activity principal carregada ao abrir o app. Verifica e solicita as permissões necessárias para desenhar sobre outros apps (Sobreposição) e acessar a câmera.",
    code: `package com.exemplo.leitorflutuante

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.widget.Button
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity

class MainActivity : AppCompatActivity() {

    private val requestOverlayLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) {
        checkPermissionsAndStart()
    }

    private val requestCameraLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { isGranted ->
        if (isGranted) {
            checkPermissionsAndStart()
        } else {
            Toast.makeText(this, "A permissão de câmera é necessária para o scanner.", Toast.LENGTH_LONG).show()
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        findViewById<Button>(R.id.btn_start_service).setOnClickListener {
            checkPermissionsAndStart()
        }
    }

    private fun checkPermissionsAndStart() {
        // 1. Verifica permissão de sobreposição (desenhar sobre os outros apps)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(this)) {
            Toast.makeText(this, "Por favor, autorize a permissão de Sobreposição.", Toast.LENGTH_LONG).show()
            val intent = Intent(
                Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                Uri.parse("package:$packageName")
            )
            requestOverlayLauncher.launch(intent)
            return
        }

        // 2. Verifica permissão de câmera
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && 
            checkSelfPermission(android.Manifest.permission.CAMERA) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
            requestCameraLauncher.launch(android.Manifest.permission.CAMERA)
            return
        }

        // 3. Se tudo estiver ok, inicia o serviço do botão flutuante
        val intent = Intent(this, FloatingButtonService::class.java)
        startService(intent)
        
        Toast.makeText(this, "Botão flutuante ativado! Vá para qualquer formulário.", Toast.LENGTH_LONG).show()
        finish() // Fecha a tela principal para permitir usar os outros apps
    }
}`
  },
  {
    name: "AndroidManifest.xml",
    language: "xml",
    path: "app/src/main/AndroidManifest.xml",
    description: "Manifesto oficial do aplicativo definindo permissões essenciais de câmera, sobreposição e registrando o serviço em segundo plano.",
    code: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.exemplo.leitorflutuante">

    <!-- Permissões exigidas -->
    <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />

    <!-- O app usa câmera -->
    <uses-feature android:name="android.hardware.camera" android:required="true" />

    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:label="Leitor Flutuante"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:supportsRtl="true"
        android:theme="@style/Theme.AppCompat.Light.NoActionBar">

        <!-- Activity principal -->
        <activity
            android:name=".MainActivity"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <!-- Activity da câmera compacta do scanner -->
        <activity
            android:name=".ScannerActivity"
            android:theme="@style/Theme.AppCompat.Translucent"
            android:screenOrientation="portrait"
            android:exported="false" />

        <!-- Serviço de segundo plano para manter o botão flutuante ativo -->
        <service
            android:name=".FloatingButtonService"
            android:enabled="true"
            android:exported="false" />

    </application>
</manifest>`
  },
  {
    name: "layout_floating_button.xml",
    language: "xml",
    path: "app/src/main/res/layout/layout_floating_button.xml",
    description: "Layout visual do botão flutuante desenhado na tela do celular.",
    code: `<?xml version="1.0" encoding="utf-8"?>
<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="wrap_content"
    android:layout_height="wrap_content">

    <ImageView
        android:id="@+id/btn_float_icon"
        android:layout_width="60dp"
        android:layout_height="60dp"
        android:layout_margin="8dp"
        android:elevation="6dp"
        android:background="@drawable/bg_floating_circle"
        android:src="@drawable/ic_barcode"
        android:padding="14sp"
        android:contentDescription="Escanear Código" />
</FrameLayout>`
  }
];
