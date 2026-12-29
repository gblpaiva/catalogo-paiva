# Paiva zerou

Catálogo dos jogos que o Paiva (Sap1n) zerou, com nota, horas e resenha.

Site: https://gblpaiva.github.io/catalogo-paiva/

Páginas estáticas, sem login, sem banco de dados e sem senha. Os dados ficam em `dados.json`.

## Atualização automática

Um robô (`robo/atualizar.py`) lê a planilha de jogos a cada 10 minutos e, se algo mudou, atualiza o `dados.json`. O link da planilha fica no segredo `PLANILHA` do repositório.
