; Personnalisation de l'installateur NyroxDebrid (electron-builder, NSIS)
;  - écran « NyroxDebrid est déjà installé » : mettre à jour / réinstaller / désinstaller
;  - fermeture propre de NyroxDebrid avant de remplacer ses fichiers (arrête aussi son propre moteur d'IA)
;  - le Setup contient l'application et le moteur llama.cpp ; les IA se téléchargent depuis l'app
;  - désinstallation : propose de supprimer aussi les données de l'utilisateur et les IA téléchargées
; NyroxDebrid est indépendant de tout autre logiciel : il n'arrête ni ne supprime aucun autre programme.

!include nsDialogs.nsh
!include WordFunc.nsh
; requis par _CHECK_APP_RUNNING (electron-builder ne l'inclut pas quand customCheckAppRunning est défini)
!include "getProcessInfo.nsh"
Var pid

; ---------- Fermeture propre de l'application ouverte ----------
; « NyroxDebrid.exe --quit » demande à l'instance ouverte de quitter (arrêt de son moteur d'IA compris) ;
; si elle ne répond pas, la méthode standard d'electron-builder prend le relais.
!macro customCheckAppRunning
  !insertmacro FIND_PROCESS "${APP_EXECUTABLE_FILENAME}" $R0
  ${if} $R0 == 0
  ${andIf} ${FileExists} "$INSTDIR\${APP_EXECUTABLE_FILENAME}"
    DetailPrint "Closing NyroxDebrid..."
    Exec '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" --quit'
    StrCpy $R1 0
    nyxWaitQuit:
      Sleep 500
      IntOp $R1 $R1 + 1
      !insertmacro FIND_PROCESS "${APP_EXECUTABLE_FILENAME}" $R0
      ${if} $R0 == 0
      ${andIf} $R1 < 20
        Goto nyxWaitQuit
      ${endIf}
  ${endIf}
  !insertmacro _CHECK_APP_RUNNING
!macroend

; Installation toujours pour l'utilisateur courant (pas de droits administrateur) : pas d'écran de choix
!macro customInstallMode
  StrCpy $isForceCurrentInstall "1"
!macroend

!ifndef BUILD_UNINSTALLER
  Var nyxInstalled   ; version installée ("" si aucune)
  Var nyxUninst      ; commande de désinstallation de la version installée
  Var nyxCmp         ; 0 = même version, 1 = installée plus récente, 2 = ce Setup plus récent
  Var nyxOptInstall
  Var nyxOptRemove

  ; ---------- Détection de la version installée ----------
  !macro customInit
    ReadRegStr $nyxInstalled HKCU "${UNINSTALL_REGISTRY_KEY}" DisplayVersion
    ReadRegStr $nyxUninst HKCU "${UNINSTALL_REGISTRY_KEY}" UninstallString
    StrCpy $nyxCmp ""
    ${if} $nyxInstalled != ""
      ${VersionCompare} "$nyxInstalled" "${VERSION}" $nyxCmp
    ${endIf}
  !macroend
  ; ---------- Écran de choix (seulement si NyroxDebrid est déjà installé) ----------
  !macro customWelcomePage
    Page custom nyxChoiceShow nyxChoiceLeave
    Function nyxChoiceShow
      ${if} $nyxInstalled == ""
        Abort
      ${endIf}
      !insertmacro MUI_HEADER_TEXT "NyroxDebrid is already installed" "Installed version: $nyxInstalled  -  this installer: ${VERSION}"
      nsDialogs::Create 1018
      Pop $0
      ${if} $nyxCmp == 2
        StrCpy $1 "A newer version of NyroxDebrid is available: $nyxInstalled  →  ${VERSION}."
        StrCpy $2 "Update to version ${VERSION} (recommended)"
      ${elseIf} $nyxCmp == 0
        StrCpy $1 "NyroxDebrid is already up to date (version ${VERSION})."
        StrCpy $2 "Reinstall version ${VERSION} (repair)"
      ${else}
        StrCpy $1 "The installed version ($nyxInstalled) is newer than this installer (${VERSION})."
        StrCpy $2 "Replace with version ${VERSION} (older)"
      ${endIf}
      ${NSD_CreateLabel} 0 0 100% 34u "$1$\r$\n$\r$\nYour settings, conversations and AI models are kept. NyroxDebrid will be closed during the operation."
      Pop $0
      ${NSD_CreateRadioButton} 10u 44u 95% 14u "$2"
      Pop $nyxOptInstall
      ${NSD_CreateRadioButton} 10u 64u 95% 14u "Uninstall NyroxDebrid from this computer"
      Pop $nyxOptRemove
      ${NSD_Check} $nyxOptInstall
      nsDialogs::Show
    FunctionEnd

    Function nyxChoiceLeave
      ${NSD_GetState} $nyxOptRemove $0
      ${if} $0 == ${BST_CHECKED}
        Exec '$nyxUninst'
        Quit
      ${endIf}
      ; mise à jour / réinstallation : même dossier, sans autre question → directement l'installation
      SendMessage $HWNDPARENT 0x408 3 ""
      Abort
    FunctionEnd
  !macroend
!endif

; ---------- Fichiers essentiels de l'utilisateur (installation et mise à jour) ----------
; Créés dans %APPDATA%\NyroxDebrid s'ils manquent ; un fichier existant n'est jamais remplacé.
!macro customInstall
  CreateDirectory "$APPDATA\NyroxDebrid"
  CreateDirectory "$APPDATA\NyroxDebrid\profil"
  CreateDirectory "$APPDATA\NyroxDebrid\sessions"
  ${ifNot} ${FileExists} "$APPDATA\NyroxDebrid\profil\config.json"
    FileOpen $R3 "$APPDATA\NyroxDebrid\profil\config.json" w
    FileWrite $R3 '{$\r$\n  "localAtStartup": true,$\r$\n  "permissionMode": "manual",$\r$\n  "uiLang": "en",$\r$\n  "firstLoadInfoDone": false$\r$\n}$\r$\n'
    FileClose $R3
  ${endIf}
  ${ifNot} ${FileExists} "$APPDATA\NyroxDebrid\journal-ia-locale.json"
    FileOpen $R3 "$APPDATA\NyroxDebrid\journal-ia-locale.json" w
    FileWrite $R3 '{$\r$\n  "derniere": null,$\r$\n  "historique": []$\r$\n}$\r$\n'
    FileClose $R3
  ${endIf}
  StrCpy $R2 0
  ${if} ${FileExists} "$APPDATA\NyroxDebrid\IA.ma"
    FileOpen $R3 "$APPDATA\NyroxDebrid\IA.ma" r
    FileSeek $R3 0 END $R2
    FileClose $R3
  ${endIf}
  ${if} $R2 == 0
    SetOverwrite on
    ; nouvelle installation : interface et consignes en anglais
    File "/oname=$APPDATA\NyroxDebrid\IA.ma" "${PROJECT_DIR}\assets\IA-defaut-en.ma"
  ${endIf}
!macroend

; ---------- Désinstallation complète ----------
; Propose aussi de supprimer les données de l'utilisateur et les IA téléchargées par NyroxDebrid (pas pendant une mise à jour).
!macro customUnInstall
  ${ifNot} ${isUpdated}
    MessageBox MB_YESNO|MB_ICONQUESTION "Also delete your NyroxDebrid data (settings, conversations) and the AI models and tools downloaded by NyroxDebrid?$\r$\n$\r$\nChoose “No” to keep them for a future reinstall." /SD IDNO IDNO keepData
      RMDir /r "$APPDATA\NyroxDebrid"
      RMDir /r "$LOCALAPPDATA\NyroxDebrid"
    keepData:
  ${endIf}
!macroend
