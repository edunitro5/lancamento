# Envio dos relatórios para o Google Drive

O app manda cada relatório em PDF para um script do Google que fica na conta da empresa.
O script grava o arquivo em `Relatórios EH Tech / <técnico> / <mês>`. Cada técnico vê só a pasta dele.

## 1. Instalar o script (uma vez, na conta Google da empresa)

1. Entre na conta Google da empresa e abra https://script.google.com → **Novo projeto**.
2. Dê o nome `Relatórios EH Tech`.
3. Apague o conteúdo do arquivo `Código.gs` e cole todo o conteúdo de `Codigo.gs` desta pasta.
4. No topo do código, em `TECNICOS`, escreva o nome de cada técnico **igual ao que ele usa em Ajustes no app**
   e o e-mail Google dele (para ele ver a própria pasta). Salve (Ctrl+S).
5. Na barra de cima, escolha a função **configurar** e clique em **Executar**.
   - O Google vai pedir permissão para acessar o Drive: **Revisar permissões** → escolha a conta da empresa →
     **Avançado** → **Acessar Relatórios EH Tech (não seguro)** → **Permitir**.
     (Aparece "não seguro" só porque o script é seu e não foi revisado pelo Google.)
   - Em **Registro de execução** aparecem a pasta criada e a **chave de cada técnico**. Anote.
6. Escolha a função **testarAviso** e clique em **Executar**. O Google pede mais uma permissão
   (enviar e-mail): autorize do mesmo jeito. Deve chegar um e-mail de teste.

## 2. Publicar o endereço

1. **Implantar** → **Nova implantação** → engrenagem → **App da Web**.
2. Executar como: **Eu** (conta da empresa). Quem pode acessar: **Qualquer pessoa**.
3. **Implantar** e copie o **URL do app da Web** (termina em `/exec`).

"Qualquer pessoa" é necessário para o celular conseguir enviar sem login. Sem a chave certa o script recusa tudo.

## 3. Configurar o celular de cada técnico

No app: **Ajustes** →
- **Nome do técnico**: igual ao da lista `TECNICOS`.
- **Endereço do envio**: o URL `/exec`.
- **Chave do técnico**: a chave dele.

Toque em **Testar envio** (deve aparecer "Funcionando") e depois em **Salvar**.

## Aviso de relatório novo

A cada relatório que chega, o script manda um e-mail com o técnico, o nome do arquivo e os links do PDF e da pasta.
- Por padrão vai para a conta da empresa. Para mandar para outro e-mail (ou vários, separados por vírgula),
  preencha `AVISAR_EMAIL` no topo do código.
- `AVISAR_ANEXAR_PDF = true` manda o PDF anexado também.
- Para ser avisado no celular na hora, deixe o Gmail com notificações ligadas para esse e-mail.
- Limite do Google: cerca de 100 e-mails por dia numa conta Gmail comum.

## Dia a dia

- Todo PDF gerado na Ficha de tempo vai sozinho para o Drive, além de ser baixado/compartilhado como antes.
- Sem internet, o PDF fica numa fila no celular e é enviado quando a conexão volta
  (ou em Ajustes → **Enviar pendentes**).
- Gerar o mesmo relatório de novo não apaga o anterior: o novo fica como `… (2).pdf`.

## Manutenção

- **Técnico novo**: acrescente na lista `TECNICOS` e rode `configurar` de novo. As chaves antigas continuam valendo.
- **Celular perdido / técnico saiu**: em `trocarChave`, escreva o nome, rode a função. A chave antiga para de funcionar.
- **Ver as chaves de novo**: rode `listarChaves`.
- **Mudou o código do script**: Implantar → Gerenciar implantações → lápis → Versão: **Nova versão** → Implantar.
  Assim o endereço `/exec` continua o mesmo.
