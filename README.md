# Acompanhamento aos Formandos

Plataforma web de registo, validação por código e análise de visitas de acompanhamento aos formandos (*Inteligência Artificial na Educação*), ligada em tempo real ao **Firebase Firestore**.

## Publicar online no GitHub Pages

O repositório já inclui o workflow automático em `.github/workflows/deploy.yml` para publicar diretamente no **GitHub Pages**.

### Passos para colocar online:

1. **Criar um repositório no GitHub** (ex.: `acompanhamento-formandos`) e enviar os ficheiros deste projeto para a branch `main`:
   ```bash
   git init
   git add .
   git commit -m "Versão inicial da plataforma"
   git branch -M main
   git remote add origin https://github.com/<O_SEU_UTILIZADOR>/<NOME_DO_REPOSITORIO>.git
   git push -u origin main
   ```
2. **Ativar o GitHub Pages**:
   - No repositório no GitHub, abrir **Settings** → **Pages**.
   - Em **Build and deployment → Source**, selecionar **GitHub Actions**.
3. **Aguardar a publicação**:
   - O workflow **Deploy para GitHub Pages** executa automaticamente a compilação (`npm run build`) e publica o site em `https://<O_SEU_UTILIZADOR>.github.io/<NOME_DO_REPOSITORIO>/`.
   - Também pode iniciar uma publicação manual a qualquer momento no separador **Actions → Deploy para GitHub Pages → Run workflow**.

> **Nota sobre Firebase**: A aplicação liga-se diretamente ao Firestore configurado em `firebase-applet-config.json`. Caso tenha restrições de domínio na chave de API da Google Cloud / Firebase Console, adicione `https://<O_SEU_UTILIZADOR>.github.io/*` aos domínios autorizados.
