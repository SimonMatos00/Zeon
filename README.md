# SiteZeon

Site da Zeon (front em React + Vite) e back end em Java com Spring Boot, seguindo o "Contrato da API do ADM Zeon" (v2).

## Estrutura

- `src/`: front em React. O painel de ADM fica em `src/admin/`, e as chamadas à API, em `src/services/`.
- `src/main/java/com/zeon/`: back end em Spring Boot (Web, Data JPA, Security com JWT, Bean Validation, H2 em arquivo).
- `src/main/resources/application.yml`: configuração do back end.
- `pom.xml`: build do back end. `package.json` e `vite.config.js`: build do front.

## Como rodar

Você precisa de Java 25 LTS, Maven e Node.js.

1. Back end (porta 8080): na raiz do projeto, rode `mvn spring-boot:run`.
2. Front (porta 5173): em outro terminal, rode `npm install` (só na primeira vez) e depois `npm run dev`. O Vite repassa `/api` para `http://localhost:8080`.

Para criar um admin ao subir o back end, defina antes as variáveis `ZEON_OWNER_EMAIL` (dono do site; padrão: o e-mail do dono no application.yml) e `ZEON_OWNER_PASSWORD`. Para o painel rodar sem o back end, crie um `.env` na raiz com `VITE_ADMIN_MOCK=true`.

Variáveis do back end, todas opcionais: `ZEON_JWT_SECRET` (use um segredo com pelo menos 32 caracteres em produção), `ZEON_UPLOADS_DIR` (padrão `./uploads`) e `ZEON_PUBLIC_BASE_URL` (padrão `http://localhost:8080/media`).

O banco fica em `./data/zeon.mv.db`. Arquivos enviados pelo ADM ficam em `./uploads` e são servidos em `/media/**`.

## Endereços da API

Públicos, sem login: `GET /api/content`, `GET /api/team`, `GET /api/portfolio/{design|web|video}`.

Login e cadastro: `POST /api/auth/register` (cria sempre como USER) e `POST /api/auth/login`. Ambos devolvem `{ token, user }`, com `user.role` em `ADMIN` ou `USER`.

Com login: `POST /api/contact` com `{ services, message }` (a mensagem precisa ter pelo menos 10 caracteres) responde `201 { id }`.

Admin, com `Authorization: Bearer <token>` de um ADMIN, em `/api/admin/…`: `POST uploads` (campo `file`; imagens até 5 MB em JPG, PNG ou WebP; vídeos até 50 MB em MP4 ou WebM), `PUT content/entry|hero|about`, `GET|POST team`, `PUT|DELETE team/{id}`, `PUT team/order`, `GET|POST portfolio/{category}`, `PUT|DELETE portfolio/{category}/{id}` e `PUT portfolio/{category}/order`.

Erros seguem o formato `{ "message": "...", "fieldErrors": { campo: mensagem } }`, com status 400, 401, 403, 404, 413 ou 415.

## Decisões de implementação

- O tipo de arquivo é conferido pela assinatura dos bytes, não pelo Content-Type enviado. Largura e altura saem do cabeçalho da imagem, inclusive em WebP.
- Os nomes dos arquivos são gerados no servidor, em pastas `ano/mês`.
- Campos que não pertencem à categoria do item (por exemplo, `palette` num item de Web) são omitidos da resposta em vez de virem como `null`.
- Novos itens entram no fim da lista. `PUT .../order` exige todos os ids, sem repetição.
- O papel do usuário é lido do banco a cada requisição, então uma troca de ADMIN para USER vale na hora.

## Pontos em aberto

- Arquivos sem uso não são apagados do disco quando um item é trocado ou removido.
- O conteúdo inicial do site não é semeado; os textos começam vazios e precisam ser preenchidos pelo ADM.
- O banco usa `ddl-auto=update`. Para produção, vale migrar para PostgreSQL ou MySQL e adicionar Flyway.
