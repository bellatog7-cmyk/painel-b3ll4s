# Painel B3LL4S com login

O site abre na tela de login. Depois de validar as credenciais no servidor, a pessoa é encaminhada ao painel. Esta configuração usa um único usuário e não precisa de banco de dados.

## Credenciais

O servidor lê três variáveis privadas:

- `PANEL_USERNAME`: usuário de acesso.
- `PANEL_PASSWORD`: senha de acesso.
- `SESSION_SECRET`: chave aleatória longa, com pelo menos 32 caracteres, usada para assinar a sessão.

Nunca coloque as credenciais em `public/`, no HTML/JavaScript do navegador, nem envie `.env.local` para um repositório público.

## Hospedar em outros serviços

Este pacote é uma aplicação Next.js que roda em Node.js. Escolha uma hospedagem que aceite aplicações Next.js/Node.js no servidor (por exemplo, um serviço de aplicações ou VPS). Um serviço que publique apenas arquivos estáticos não consegue proteger esse login.

1. Envie o conteúdo desta pasta para um repositório privado ou para o gerenciador de arquivos da hospedagem.
2. Configure Node.js 20.9 ou superior.
3. Configure o comando de instalação como `npm install`, o de compilação como `npm run build` e o de inicialização como `npm start`.
4. Cadastre `PANEL_USERNAME`, `PANEL_PASSWORD` e `SESSION_SECRET` na área de variáveis privadas/segredos da hospedagem.
5. Publique o projeto e abra o endereço fornecido pelo serviço.

Se a hospedagem permitir editar arquivos privados no servidor, copie `.env.example` para `.env.local` e edite esse arquivo no Bloco de Notas. Mantenha-o fora de `public/` e de repositórios públicos; reinicie a aplicação depois de alterar as credenciais.

### Vercel

No projeto, abra **Settings → Environment Variables** e cadastre as três variáveis. Para trocar o usuário ou a senha, edite `PANEL_USERNAME` ou `PANEL_PASSWORD` ali e faça um novo deploy; as mudanças se aplicam a novos deploys. [Documentação da Vercel](https://vercel.com/docs/environment-variables/managing-environment-variables).

## Usar um domínio próprio

Depois de publicar, adicione o domínio no painel da hospedagem. O provedor mostrará os registros DNS necessários; configure-os no site onde comprou ou gerencia o domínio. Quando o DNS estiver apontado e o HTTPS ativo, acesse o login usando `https://`. Os registros exatos variam conforme o provedor.

## Sessão

- Cookie de sessão `HttpOnly`, `SameSite=Lax`, com duração de 8 horas.
- O painel e as rotas internas exigem sessão válida.
- Use apenas dados fictícios no painel de demonstração; os documentos gerados não têm validade legal.

## Rodar localmente

Instale Node.js 20.9 ou superior, copie `.env.example` para `.env.local`, preencha as três variáveis e rode `npm install` e `npm run dev`.
