# Configuração

## 1. Supabase

1. Abra o SQL Editor do Supabase.
2. Execute todo o conteúdo de `supabase.sql`.
3. Em Authentication > Providers, confirme que Email está habilitado.
4. Em Authentication > Users, crie o usuário administrador.
5. Use o e-mail e a senha desse usuário no botão de engrenagem do calendário.

## 2. GitHub Pages

1. Crie um repositório no GitHub.
2. Envie estes arquivos para a branch `main`.
3. Em Settings > Pages, selecione Source: GitHub Actions.
4. Aguarde o workflow publicar o site.

O arquivo `config.js` contém apenas a URL pública e a publishable key. Nunca adicione uma `service_role` key a este projeto.
