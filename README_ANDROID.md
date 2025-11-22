# IPTV Player - Android Studio Kurulum Rehberi

Bu rehber, Android Studio kullanarak IPTV Player APK'sını nasıl oluşturacağınızı adım adım anlatır.

## 📋 Gereksinimler

1. **Android Studio** (En son sürüm)
   - İndirin: https://developer.android.com/studio

2. **Java JDK 17** veya üstü
   - Android Studio ile birlikte gelir

## 🚀 APK Oluşturma Adımları

### Adım 1: Android Studio'yu Açın
1. Android Studio'yu başlatın
2. "Open an Existing Project" seçin
3. `android` klasörünü seçin (zip içindeki)

### Adım 2: Gradle Sync
1. Android Studio projeyi açtığında otomatik olarak Gradle sync başlar
2. Alt kısımda "Sync finished" mesajını bekleyin
3. Hata alırsanız: **File → Sync Project with Gradle Files**

### Adım 3: APK Build Et

#### A) Debug APK (Test için)
1. Menüden: **Build → Build Bundle(s) / APK(s) → Build APK(s)**
2. İşlem bitince "locate" linkine tıklayın
3. APK şurada olacak: `android/app/build/outputs/apk/debug/app-debug.apk`

#### B) Release APK (Yayın için)
1. Menüden: **Build → Generate Signed Bundle / APK**
2. "APK" seçin, Next
3. "Create new..." ile keystore oluşturun:
   - Key store path: Bir yer seçin (örn: iptv-keystore.jks)
   - Password: Güçlü bir şifre
   - Alias: iptv-key
   - Validity: 25 yıl
   - İsim bilgilerini doldurun
4. Next → Release → Finish
5. APK: `android/app/build/outputs/apk/release/app-release.apk`

### Adım 4: APK'yı Test Edin
1. APK dosyasını Android cihazınıza kopyalayın
2. "Bilinmeyen kaynaklardan yükleme"yi etkinleştirin
3. APK'ya tıklayarak yükleyin

## 📱 Cihaza Kurulum

### USB ile Kurulum
```bash
adb install app-debug.apk
```

### TV Box'a Kurulum
1. APK'yı USB'ye kopyalayın
2. USB'yi TV Box'a takın
3. Dosya yöneticisi ile APK'yı bulun
4. Yükleyin

## 🔧 Sık Karşılaşılan Sorunlar

### "Gradle sync failed"
- **File → Invalidate Caches → Invalidate and Restart**
- Internet bağlantınızı kontrol edin

### "SDK not found"
- **File → Project Structure → SDK Location**
- Android SDK path'i kontrol edin

### "Java version mismatch"
- **File → Settings → Build → Build Tools → Gradle**
- Gradle JDK: 17 veya üstü seçin

### "Build failed"
- **Build → Clean Project**
- Sonra: **Build → Rebuild Project**

## 📦 APK Boyutu Küçültme (Opsiyonel)

`android/app/build.gradle` dosyasında:

```gradle
buildTypes {
    release {
        minifyEnabled true
        shrinkResources true
        proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
    }
}
```

## 🎯 Uygulama Bilgileri

- **Package Name:** com.iptvplayer.app
- **App Name:** IPTV Player
- **Min SDK:** Android 7.0 (API 24)
- **Target SDK:** En son
- **Version:** 1.0.0

## 📝 Notlar

1. **Debug APK:** Test için uygundur, boyutu büyüktür
2. **Release APK:** Yayın için, optimize edilmiş, küçük boyut
3. **Keystore:** Kaybetmeyin! Uygulama güncellemeleri için gerekli
4. **Android TV:** Otomatik desteklenir, kumanda ile kullanılabilir

## 🆘 Yardım

Sorun yaşarsanız:
1. Android Studio'yu yeniden başlatın
2. "Build → Clean Project" yapın
3. Gradle cache'i temizleyin: `~/.gradle/caches/`
4. Projeyi yeniden açın

## 🎉 Başarılı!

APK oluşturduktan sonra:
- ✅ Android telefon/tablet
- ✅ Android TV
- ✅ TV Box
- ✅ Fire TV Stick

cihazlarında çalışacaktır!

---

**Not:** İlk defa Android Studio kullanıyorsanız, bağımlılıkları indirmesi 10-15 dakika sürebilir.
