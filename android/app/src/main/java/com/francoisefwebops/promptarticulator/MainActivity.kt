package com.francoisefwebops.promptarticulator

import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlertDialog
import android.app.ProgressDialog
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.core.content.FileProvider
import androidx.webkit.WebViewAssetLoader
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.concurrent.Executors

class MainActivity : Activity() {
    private lateinit var webView: WebView
    private val updateExecutor = Executors.newSingleThreadExecutor()
    private var checkDialog: AlertDialog? = null
    private var downloadProgress: ProgressDialog? = null
    private var pendingUpdateFile: File? = null

    private val assetLoader by lazy {
        WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        window.statusBarColor = Color.rgb(11, 18, 32)
        window.navigationBarColor = Color.rgb(11, 18, 32)

        webView = WebView(this)
        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            javaScriptCanOpenWindowsAutomatically = false
            setSupportMultipleWindows(false)
            setSupportZoom(false)
            builtInZoomControls = false
            displayZoomControls = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O) {
                safeBrowsingEnabled = true
            }
        }

        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
        webView.addJavascriptInterface(NativeBridge(), "PromptArticulatorNative")
        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView?, request: WebResourceRequest?
            ): WebResourceResponse? {
                val url = request?.url ?: return blockedResponse()
                return if (url.host == ASSET_HOST) assetLoader.shouldInterceptRequest(url)
                else blockedResponse()
            }

            override fun shouldOverrideUrlLoading(
                view: WebView?, request: WebResourceRequest?
            ): Boolean = request?.url?.host != ASSET_HOST
        }

        setContentView(webView)
        webView.loadUrl(START_URL)
    }

    private fun blockedResponse() = WebResourceResponse(
        "text/plain", "UTF-8", ByteArrayInputStream(ByteArray(0))
    )

    private inner class NativeBridge {
        @JavascriptInterface
        fun copyText(text: String) {
            runOnUiThread {
                val clipboard = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                clipboard.setPrimaryClip(ClipData.newPlainText("Prompt Articulator prompt", text))
            }
        }

        @JavascriptInterface
        fun shareText(text: String) {
            runOnUiThread {
                val sendIntent = Intent(Intent.ACTION_SEND).apply {
                    type = "text/plain"
                    putExtra(Intent.EXTRA_TEXT, text)
                }
                startActivity(Intent.createChooser(sendIntent, getString(R.string.share_prompt)))
            }
        }

        @JavascriptInterface
        fun checkForUpdates() {
            runOnUiThread { checkForUpdatesManually() }
        }
    }

    private data class ReleaseInfo(
        val version: String,
        val notes: String,
        val apkUrl: String,
        val checksumUrl: String
    )

    private fun checkForUpdatesManually() {
        AlertDialog.Builder(this)
            .setTitle("Check for updates?")
            .setMessage("Prompt Articulator will contact GitHub to check for a newer signed release. No download happens unless you choose to install it.")
            .setNegativeButton("Cancel", null)
            .setPositiveButton("Check") { _, _ -> fetchLatestRelease() }
            .show()
    }

    private fun fetchLatestRelease() {
        checkDialog = AlertDialog.Builder(this)
            .setTitle("Checking for updates")
            .setMessage("Contacting the official Prompt Articulator release page…")
            .setCancelable(false)
            .setNegativeButton("Close", null)
            .create()
        checkDialog?.show()

        updateExecutor.execute {
            try {
                val json = JSONObject(readUrl(API_URL))
                if (json.optBoolean("draft") || json.optBoolean("prerelease")) {
                    throw IllegalStateException("The latest GitHub release is not a stable public release.")
                }
                val tag = json.getString("tag_name")
                val version = tag.removePrefix("v")
                if (!VERSION_PATTERN.matches(version)) {
                    throw IllegalStateException("The published version number is not in the expected format.")
                }
                val assets = json.getJSONArray("assets")
                var apkUrl: String? = null
                var checksumUrl: String? = null
                for (index in 0 until assets.length()) {
                    val asset = assets.getJSONObject(index)
                    when (asset.optString("name")) {
                        APK_NAME -> apkUrl = asset.optString("browser_download_url")
                        CHECKSUM_NAME -> checksumUrl = asset.optString("browser_download_url")
                    }
                }
                val expectedPrefix = "https://github.com/$REPOSITORY/releases/download/$tag/"
                if (apkUrl == null || checksumUrl == null ||
                    !apkUrl.startsWith(expectedPrefix) || !checksumUrl.startsWith(expectedPrefix)
                ) {
                    throw IllegalStateException("The release is missing its expected APK or checksum asset.")
                }
                val release = ReleaseInfo(
                    version = version,
                    notes = json.optString("body").take(MAX_RELEASE_NOTES),
                    apkUrl = apkUrl,
                    checksumUrl = checksumUrl
                )
                runOnUiThread {
                    checkDialog?.dismiss()
                    checkDialog = null
                    showReleaseResult(release)
                }
            } catch (error: Exception) {
                runOnUiThread {
                    checkDialog?.dismiss()
                    checkDialog = null
                    showUpdateError(error.message ?: "Could not check for updates. Try again later.")
                }
            }
        }
    }

    private fun showReleaseResult(release: ReleaseInfo) {
        val currentVersion = packageManager.getPackageInfo(packageName, 0).versionName ?: "0"
        if (compareVersions(release.version, currentVersion) <= 0) {
            AlertDialog.Builder(this)
                .setTitle("You're up to date")
                .setMessage("Installed version: $currentVersion\nLatest release: ${release.version}\n\nNo update is needed.")
                .setPositiveButton("OK", null)
                .show()
            return
        }

        val notes = release.notes.ifBlank { "No release notes were provided." }
        AlertDialog.Builder(this)
            .setTitle("Prompt Articulator ${release.version} is available")
            .setMessage("Installed version: $currentVersion\nNew version: ${release.version}\n\n$notes\n\nDownload and verify this update? Android will ask you to confirm installation. Your current app and local drafts remain in place unless Android accepts the update.")
            .setNegativeButton("Not now", null)
            .setPositiveButton("Download update") { _, _ -> downloadAndVerify(release) }
            .show()
    }

    private fun downloadAndVerify(release: ReleaseInfo) {
        downloadProgress = ProgressDialog(this).apply {
            setTitle("Downloading update")
            setMessage("Downloading the signed APK…")
            setCancelable(false)
            show()
        }
        updateExecutor.execute {
            try {
                val checksumText = readUrl(release.checksumUrl)
                val expectedHash = Regex("(?i)^([a-f0-9]{64})\\s+").find(checksumText)?.groupValues?.get(1)
                    ?: throw IllegalStateException("The release checksum file is invalid.")
                val apkFile = File(cacheDir, "prompt-articulator-update.apk")
                downloadFile(release.apkUrl, apkFile)
                val actualHash = sha256(apkFile)
                if (!actualHash.equals(expectedHash, ignoreCase = true)) {
                    apkFile.delete()
                    throw IllegalStateException("The downloaded APK failed its SHA-256 check. It will not be installed.")
                }
                runOnUiThread {
                    downloadProgress?.dismiss()
                    downloadProgress = null
                    pendingUpdateFile = apkFile
                    prepareInstaller(apkFile)
                }
            } catch (error: Exception) {
                runOnUiThread {
                    downloadProgress?.dismiss()
                    downloadProgress = null
                    showUpdateError(error.message ?: "The update could not be downloaded.")
                }
            }
        }
    }

    private fun prepareInstaller(apkFile: File) {
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O &&
            !packageManager.canRequestPackageInstalls()
        ) {
            AlertDialog.Builder(this)
                .setTitle("Allow installation from this source")
                .setMessage("Android requires your permission to install an APK that you explicitly requested. Enable this for Prompt Articulator, then return here to continue.")
                .setNegativeButton("Cancel") { _, _ -> pendingUpdateFile = null }
                .setPositiveButton("Open settings") { _, _ ->
                    val intent = Intent(
                        android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:$packageName")
                    )
                    startActivityForResult(intent, INSTALL_PERMISSION_REQUEST)
                }
                .show()
            return
        }
        launchPackageInstaller(apkFile)
    }

    private fun launchPackageInstaller(apkFile: File) {
        try {
            val uri = FileProvider.getUriForFile(
                this, "$packageName.fileprovider", apkFile
            )
            val intent = Intent(Intent.ACTION_VIEW).apply {
                setDataAndType(uri, APK_MIME)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            startActivity(intent)
        } catch (error: Exception) {
            showUpdateError(error.message ?: "Android could not open the package installer.")
        }
    }

    @Deprecated("Deprecated by Android; retained for minimum SDK compatibility.")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == INSTALL_PERMISSION_REQUEST) {
            val file = pendingUpdateFile
            if (android.os.Build.VERSION.SDK_INT < android.os.Build.VERSION_CODES.O ||
                packageManager.canRequestPackageInstalls()
            ) {
                if (file != null && file.exists()) launchPackageInstaller(file)
            } else {
                pendingUpdateFile = null
                showUpdateError("Installation permission was not enabled. Your current app was not changed.")
            }
        }
    }

    private fun readUrl(address: String): String {
        val connection = (URL(address).openConnection() as HttpURLConnection).apply {
            requestMethod = "GET"
            connectTimeout = NETWORK_TIMEOUT_MS
            readTimeout = NETWORK_TIMEOUT_MS
            setRequestProperty("User-Agent", "Prompt-Articulator-Android")
            setRequestProperty("Accept", "application/vnd.github+json")
            instanceFollowRedirects = true
        }
        try {
            if (connection.responseCode !in 200..299) {
                throw IllegalStateException("GitHub returned HTTP ${connection.responseCode}.")
            }
            return connection.inputStream.bufferedReader(Charsets.UTF_8).use { it.readText() }
        } finally {
            connection.disconnect()
        }
    }

    private fun downloadFile(address: String, destination: File) {
        val connection = (URL(address).openConnection() as HttpURLConnection).apply {
            connectTimeout = NETWORK_TIMEOUT_MS
            readTimeout = NETWORK_TIMEOUT_MS
            setRequestProperty("User-Agent", "Prompt-Articulator-Android")
            instanceFollowRedirects = true
        }
        try {
            if (connection.responseCode !in 200..299) {
                throw IllegalStateException("GitHub returned HTTP ${connection.responseCode} for the APK.")
            }
            val length = connection.contentLength.toLong()
            if (length > MAX_APK_BYTES) throw IllegalStateException("The APK is larger than the allowed download limit.")
            connection.inputStream.use { input ->
                FileOutputStream(destination).use { output ->
                    val buffer = ByteArray(16 * 1024)
                    var total = 0L
                    while (true) {
                        val count = input.read(buffer)
                        if (count < 0) break
                        total += count
                        if (total > MAX_APK_BYTES) throw IllegalStateException("The APK is larger than the allowed download limit.")
                        output.write(buffer, 0, count)
                    }
                }
            }
        } finally {
            connection.disconnect()
        }
    }

    private fun sha256(file: File): String {
        val digest = MessageDigest.getInstance("SHA-256")
        file.inputStream().use { input ->
            val buffer = ByteArray(16 * 1024)
            while (true) {
                val count = input.read(buffer)
                if (count < 0) break
                digest.update(buffer, 0, count)
            }
        }
        return digest.digest().joinToString("") { "%02x".format(it) }
    }

    private fun compareVersions(left: String, right: String): Int {
        val a = left.split(".").map { it.toIntOrNull() ?: 0 }
        val b = right.removePrefix("v").split(".").map { it.toIntOrNull() ?: 0 }
        for (index in 0 until maxOf(a.size, b.size)) {
            val difference = (a.getOrElse(index) { 0 }).compareTo(b.getOrElse(index) { 0 })
            if (difference != 0) return difference
        }
        return 0
    }

    private fun showUpdateError(message: String) {
        AlertDialog.Builder(this)
            .setTitle("Update not completed")
            .setMessage("$message\n\nPrompt Articulator remains installed and usable.")
            .setPositiveButton("OK", null)
            .show()
    }

    @Deprecated("Deprecated by Android; retained for compatibility with the minimum SDK.")
    override fun onBackPressed() {
        if (::webView.isInitialized && webView.canGoBack()) webView.goBack()
        else super.onBackPressed()
    }

    override fun onDestroy() {
        checkDialog?.dismiss()
        downloadProgress?.dismiss()
        updateExecutor.shutdownNow()
        if (::webView.isInitialized) {
            webView.apply {
                stopLoading()
                removeJavascriptInterface("PromptArticulatorNative")
                destroy()
            }
        }
        super.onDestroy()
    }

    companion object {
        private const val ASSET_HOST = "appassets.androidplatform.net"
        private const val START_URL = "https://appassets.androidplatform.net/assets/index.html"
        private const val REPOSITORY = "Francois-EF-WebOps/prompt-articulator"
        private const val API_URL = "https://api.github.com/repos/$REPOSITORY/releases/latest"
        private const val APK_NAME = "Prompt-Articulator.apk"
        private const val CHECKSUM_NAME = "Prompt-Articulator.apk.sha256"
        private const val APK_MIME = "application/vnd.android.package-archive"
        private const val NETWORK_TIMEOUT_MS = 20_000
        private const val MAX_APK_BYTES = 100L * 1024L * 1024L
        private const val MAX_RELEASE_NOTES = 8_000
        private const val INSTALL_PERMISSION_REQUEST = 7401
        private val VERSION_PATTERN = Regex("^\\d+(\\.\\d+){1,3}$")
    }
}
