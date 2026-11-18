# 灰潮 Android 版

[ASHTIDE.apk](../release/ASHTIDE.apk) 是可直接安装的离线版本。应用名为「灰潮」，包名为 `cn.ashtide.game`，适用于 Android 9（API 28）及以上版本。安装后可在设备设置中关闭网络并直接游玩。

Android 容器使用系统 WebView。HTML、脚本、图片与声音都来自 APK，应用使用固定的本地 HTTPS 来源保存进度。返回键关闭当前面板或打开暂停菜单，标题画面可返回系统。切换至后台时暂停、存档，横竖屏切换保留当前场景。相同签名的升级包可保留进度，卸载或清除应用数据会删除存档。

1.0.1 修复了 Android 9 出厂 WebView 66 在游戏内旋转时可能保留旧画面的问题。Chromium 70 以下直接将页面绘制到软件窗口，较新的 WebView 继续使用硬件加速。

## 重建 APK

构建需要 Python 3.9+、JDK 17、Android SDK Platform 35、Android SDK Build Tools 35.0.0 和 esbuild 0.25.12。可通过 Android SDK Manager 安装 `platforms;android-35`、`build-tools;35.0.0` 和 `platform-tools`。esbuild 可通过 `npm install --prefix /tmp/ashtide-build-tools esbuild@0.25.12` 安装。

```sh
export ANDROID_HOME="$HOME/Android/Sdk"
export JAVA_HOME=/path/to/jdk-17
export ASHTIDE_ESBUILD=/tmp/ashtide-build-tools/node_modules/.bin/esbuild
python3 android/build.py
```

构建会重新读取根目录的 `index.html`、其中引用的所有本地脚本与样式，以及整个 `assets/` 目录。构建产物的 JavaScript 会转译到 Chromium 65 语法，并附带旧版 WebView 所需的标准 API 与布局兼容层。构建过程会验证签名和 ZIP 对齐，随后以原子替换写入 `release/ASHTIDE.apk`。

## 发行签名

相同包名的覆盖安装需要沿用现有私钥。默认签名库保存在仓库外的 `~/.local/share/ashtide-signing/release.p12`，密码文件在同目录的 `store-password`。签名库和密码均应独立备份并限制访问。当前发行证书的 SHA-256 指纹为 `145621a6ed86959dc68584b245f4631aa30e7628567e89424dbe35a6376ab982`。

| 环境变量 | 用途 |
| --- | --- |
| `ASHTIDE_KEYSTORE` | 指向已有的 PKCS12 签名库 |
| `ASHTIDE_KEY_ALIAS` | 签名条目，默认 `ashtide` |
| `ASHTIDE_STORE_PASSWORD` | 从构建环境提供密码 |
| `ASHTIDE_PASSWORD_FILE` | 从私有文件读取密码，可代替密码环境变量 |

仅在首次建立独立发行身份时使用 `python3 android/build.py --init-key`。它会创建随机密码及 3072 位 RSA 签名私钥。更新既有发行版时请恢复原有签名凭据，并同步提升 `AndroidManifest.xml` 里的 `versionCode` 和 `versionName`。

## 安装与检查

```sh
"$ANDROID_HOME/build-tools/35.0.0/apksigner" verify --verbose --print-certs release/ASHTIDE.apk
"$ANDROID_HOME/build-tools/35.0.0/aapt" dump badging release/ASHTIDE.apk
"$ANDROID_HOME/platform-tools/adb" install -r release/ASHTIDE.apk
"$ANDROID_HOME/platform-tools/adb" shell am start -n cn.ashtide.game/.FieldActivity
```

开发时可用 `python3 android/build.py --inspect --output /tmp/ashtide-inspect.apk` 创建允许 WebView 远程调试的本地测试包。发行构建关闭此功能。
