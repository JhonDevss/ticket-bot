# 🎫 Sistema de Tickets - Bot Discord

## ⚙️ Configuração Inicial

Assim que o bot entrar no seu servidor, siga estes passos:

### 1. Configurar o Sistema de Tickets
Use o comando `/ticket config` para abrir o painel de configuração e defina:

- **Modo**: Chat normal ou Tópico privado
- **Cargos Staff**: Quem pode gerenciar tickets
- **Categorias**: Onde os tickets serão criados/arquivados
- **Canal de Tópicos**: Para criar tickets como tópicos privados
- **Canal de Logs**: Para registrar todas as ações

### 2. Criar o Painel de Abertura
Use o comando `/ticket panel` para criar e personalizar o painel que os membros usarão para abrir tickets.

### 3. Enviar o Painel
Use o comando `/ticket panel_send #canal` para enviar o painel em um canal visível para os membros.

---

## 📝 Comandos Disponíveis

### `/ticket config`
**Descrição**: Abre o painel de configuração do sistema de tickets.

**Acesso**: Administradores apenas

**O que você pode fazer**:
- Escolher entre modo "Chat Normal" ou "Tópico Privado"
- Definir cargos que têm permissão para gerenciar tickets
- Configurar categorias para tickets abertos e fechados
- Definir um canal para logs de todas as ações
- Configurar um canal para criar tickets como tópicos

### `/ticket panel`
**Descrição**: Abre o editor do painel de abertura de tickets.

**Acesso**: Administradores apenas

**Recursos disponíveis**:
- **Descrição**: Personalize o texto que aparece no painel
- **Imagens**: Adicione thumbnail e imagem de destaque
- **Cores**: Customize a cor de destaque
- **Botões/Opções**: Adicione categorias de tickets
- **Preview em Tempo Real**: Veja as mudanças enquanto edita

---

### `/ticket panel_send [canal]`
**Descrição**: Envia o painel configurado para um canal específico.

**Acesso**: Administradores apenas

**Parâmetros**:
- `canal` (obrigatório): O canal onde o painel será enviado

**Exemplo de uso**:
```
/ticket panel_send #suporte
```

---

### `/ticket unclaim [canal]`
**Descrição**: Remove o "claim" (atribuição) de um ticket, liberando-o para outro staff.

**Acesso**: Staff apenas

**Parâmetros**:
- `canal` (opcional): O ticket a ser desatribuído. Se não especificar, usa o canal atual.

**Exemplo de uso**:
```
/ticket unclaim
```
ou
```
/ticket unclaim #ticket-001
```

---

## 🎨 Sistema de Painel

### Estrutura do Painel

O painel é a interface principal que os membros usam para abrir tickets. Ele pode ser:

#### Tipo: **Botões**
Cada categoria aparece como um botão clicável.

```
┌─────────────────────────────┐
│   🎫 Abra seu Ticket        │
│   Clique em uma opção       │
├─────────────────────────────┤
│  [📧 Suporte] [💰 Vendas]   │
│  [🐛 Bug Report] [❓ Dúvida] │
└─────────────────────────────┘
```

#### Tipo: **Menu de Seleção**
As categorias aparecem em um dropdown.

```
┌─────────────────────────────┐
│   🎫 Abra seu Ticket        │
│   Selecione a categoria     │
├─────────────────────────────┤
│  ▼ Selecione a categoria... │
│    📧 Suporte               │
│    💰 Vendas                │
│    🐛 Bug Report            │
│    ❓ Dúvida                 │
└─────────────────────────────┘
```

### Personalizando o Painel

Ao usar `/ticket panel`, você pode:

1. **Editar Descrição**: Customize o texto que aparece
   - Suporta Markdown (negrito, itálico, títulos)
   - Máximo: 2000 caracteres

2. **Adicionar Imagens**:
   - **Thumbnail**: Pequena imagem no canto (URL)
   - **Imagem**: Imagem grande de fundo (URL)

3. **Definir Cores**:
   - Use formato HEX (#5865F2)
   - Cores padrão: Azul

4. **Adicionar Categorias**:
   - **Nome**: Label do botão (máx. 80 caracteres)
   - **Categoria**: Tipo de ticket (máx. 100 caracteres)
   - **Emoji**: Emoji opcional para o botão
   - **Estilo**: Cor do botão (Primário/Secundário/Sucesso/Perigo)

### Variáveis de Template

Ao configurar o **Nome do Ticket** em `/ticket config`, você pode usar variáveis que serão substituídas automaticamente:

| Variável | Descrição | Exemplo |
|----------|-----------|---------|
| `{user}` | Nome de usuário de quem abriu | `ticket-joao` |
| `{id}` | ID de quem abriu | `ticket-123456789` |
| `{counter}` | Número sequencial do ticket | `ticket-0042` |
| `{category}` | Categoria do ticket | `ticket-suporte` |
| `{date}` | Data no formato YYYYMMDD | `ticket-20260216` |

**Exemplos de templates**:
- `ticket-{counter}` → `ticket-0001`, `ticket-0002`, etc.
- `{user}-{counter}` → `joao-0001`, `maria-0002`, etc.
- `{category}-{date}` → `suporte-20260216`, etc.
- `{id}-{user}` → `123456789-joao`, etc.

---

## ⚡ Dicas Importantes

### ✅ Boas Práticas

1. **Organize suas categorias**: Use nomes claros (Suporte, Vendas, etc.)
2. **Defina as cores**: Diferentes cores para diferentes tipos de ticket
3. **Use emojis**: Facilita a identificação rápida
4. **Configure logs**: Sempre tenha um registro das ações
5. **Teste antes**: Sempre teste em um canal privado primeiro

### ⚠️ Coisas a Evitar

1. ❌ Não deixe a descrição vazia - use o padrão ou customize
2. ❌ Não adicione mais de 25 categorias
3. ❌ Não use URLs inválidas para imagens
4. ❌ Não configure a mesma categoria duas vezes
5. ❌ Não remova permissões do bot em canais de tickets

---

## 🆘 Troubleshooting

### Problema: Painel não aparece
**Solução**: Verifique se o bot tem permissão de `Enviar Mensagens` no canal

### Problema: Tickets não são criados
**Solução**: Configure as categorias em `/ticket config` primeiro

### Problema: Emoji não aparece
**Solução**: Use apenas emojis válidos do Discord ou Unicode

### Problema: Staff não consegue gerenciar
**Solução**: Adicione o cargo staff em `/ticket config`

### Problema: Tickets não fecham
**Solução**: Confirme dentro de 30 segundos

---

## 📊 Dados Armazenados

O bot usa **SQLite** para armazenar:
- Configurações do servidor
- Dados do painel
- Informações dos tickets (criador, status, etc.)
- Histórico de ações

---

## 🤝 Suporte

Se encontrar problemas ou tiver sugestões:
1. Verifique o README novamente
2. Consule o FAQ abaixo
3. Entre em contato comigo pelo chat.

---

## ❓ FAQ

**P: Posso ter múltiplos painéis?**
R: Não, há apenas um painel por servidor. Reenvie em diferentes canais conforme necessário.

**P: Quantos tickets posso ter simultâneos?**
R: Ilimitados! O bot usa SQLite para gerenciar qualquer número.

**P: Os tickets são privados?**
R: Sim! Apenas o criador e staff conseguem ver. Em tópicos, é completamente privado.

**P: Posso exportar os logs?**
R: Os logs ficam no canal configurado. Você pode exportar por lá.

**P: O bot funciona em DMs?**
R: Não, apenas em servidores.

**P: Posso customizar as cores dos botões?**
R: Sim! Cada categoria pode ter sua própria cor.

**P: Posso usar Custom Emojis?**
R: Sim! Desde que o bot tenha acesso a eles no servidor.

---

## �️ Stack Tecnológico

Este bot foi desenvolvido com:

- **Framework Base**: [@constatic/base](https://constatic-docs.vercel.app/en) by [@rinckodev](https://github.com/rinckodev)
- **Bot Framework**: Discord.js 14.25.1
- **Linguagem**: TypeScript
- **Banco de Dados**: SQLite com better-sqlite3
- **Ferramentas**: tsx para desenvolvimento

### Sobre o Sistema de Tickets

⚠️ **100% Autoral** — Todo o código do sistema foi desenvolvido do zero, incluindo:
- Sistema de configuração avançado
- Painel interativo
- Gerenciamento de instâncias de tickets
- Logs detalhados de ações
- Suporte a variáveis de template
- Interface de usuário customizável

A base [@constatic/base](https://constatic-docs.vercel.app/en) foi utilizada apenas para agilizar o desenvolvimento inicial, fornecendo estrutura de projeto e utilitários comuns. Todo o código utilizado no sistema de tickets é criação original.

---

## �📝 Versão

**Sistema de Tickets v1.0.0**
