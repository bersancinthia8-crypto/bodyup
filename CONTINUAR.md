# BodyUp: ponto de retomada

Responder em pt-BR, curto. A dona do projeto quer gastar pouco crédito. Este repositório é PÚBLICO: nada de dados pessoais, senhas ou chaves aqui.

## Regra de sessão
Com o contexto perto de 50%: atualizar este arquivo, commit e push na `main`, resumir em poucas linhas e continuar em uma sessão nova com este repositório.

## Publicação
Artefato público `BodyUp`, slug `37a803ac-0947-4faa-8bc3-07e280c3a048`. Conferir a versão com `get_artifact` e publicar com `publish_files` (patch, `shared_live:"public"`, `artifact_title:"BodyUp"`), só os arquivos alterados. Última versão no ar: ver "Estado". Não enviar `CONTINUAR.md`, `CLAUDE.md`, `README.md` nem `ferramentas/`.
CSP: scripts só de jsdelivr/cdnjs/unpkg, imagens próprias. A página roda em iframe, sem câmera direta (usar input de arquivo).

## Como é feito
ES modules sem build, three 0.170.0 por importmap. `core.js` (rotas, X telas, A ações, IN entradas, F formulários), `home.js`, `food.js`, `train.js`, `me.js`, `photos.js` (antes e depois, foto do perfil), `onboarding.js`, `engine.js` (cálculos), `scene3d.js` (`stage.mount`), `fotos-comida.js`.
Imagens: `assets/foto` comida real CC BY 2.0 (créditos em Ajustes) e `f-*` por IA, `assets/prato` 3D, `assets/gente` pessoas fictícias criadas por IA, `assets/sport`, `assets/ex`.

## Regras
- Não mudar chaves de dados (`bodyup1`, `bodyup-ses`, `bodyup-ob`, `bodyup-fotos`, `data/users/{uid}/estado`); só campos novos opcionais.
- Fotos de corpo só para adultos e só no aparelho. Menores sem peso, calorias ou fotos.
- Não inventar foto, CRN, contato ou agenda da nutricionista Cinthia Bersan (usar CB). Sem contador falso, sem imagem de pessoa real sem autorização, sem copiar outras marcas.
- Receita adaptada nunca usa foto. Contraste 4,5, alvos de 44px, largura mínima 360, claro e escuro, movimento reduzido. Sem emoji, sem travessão nos textos.

## Estado (24/12/2026)
- No ar: tema preto padrão (claro é opção em Ajustes), relógio digital, foto de homem na academia (`homem.webp`) no Início e na primeira tela do cadastro, anéis de progresso, menu Início/Nutrição/Flash AI/Treino/Perfil, cartões, Perfil completo com antes e depois. Supino fora da biblioteca e dos treinos (dados mantidos para históricos antigos).
- Fotos de `assets/gente` prontas, conferidas e publicadas. Não há etapa obrigatória aberta: seguir o próximo pedido da dona.
- Fotos `assets/foto/f-*.webp` (frutas, lanches e pratos) e `gente/homem.webp` foram criadas por IA com RealVisXL Lightning em diffusers: Euler trailing, 4 ou 5 passos, unet bfloat16, VAE float32, 2 a 5 min cada.
- Falta (ideias para polir): frango com mandioca, cuscuz com queijo e batata-doce com ovo dividem foto com prato parecido; testar no celular dela.
- Aguardando a dona: CRN, foto e contato da nutricionista; revisão profissional; pagamento; relógios e e-mails. Falta testar em aparelho físico, voz, microfone e IA ao vivo.

## Testar
`node ferramentas/srv.mjs` (porta 8123) e `node ferramentas/c.cjs 390 claro inicio,perfil`. Os caminhos no topo dos scripts podem precisar de ajuste; o three local vem de `npm i three@0.170.0`.
