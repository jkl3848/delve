# Grammar

A compact description of Delve's syntax, for the curious and for anyone writing tools. It's written in a loose EBNF: `[ x ]` is optional, `{ x }` repeats zero or more times, and `'word'` is literal.

## Lexical

```
rune comment  = '#' { any char except new line }
block comment = '#[' { any char } ']#'
name          = letter_or_underscore { letter | digit | '_' }
number        = digit { digit | '_' } [ '.' digit { digit | '_' } ]
text          = '"' { char | escape | '{' expression '}' } '"'
escape        = '\n' | '\t' | '\r' | '\"' | '\\' | '\{' | '\}'
```

There's no new-line token. A statement ends where its expression can't go any further, so an expression can run over several lines, and a line that starts with an operator like `+` or `and` carries on the line above. Two exceptions keep things predictable:

- A `(` or `[` at the start of a line starts a new statement, rather than calling or indexing the line above.
- `shout`, `haul` and `quake` with nothing after them on the same line take no value.

`;` can separate statements on one line, but is never required.

## Statements

```
program    = { statement }
block      = '{' { statement } '}'

statement  = [ 'offer' ] declaration
           | 'shout' [ expression { ',' expression } ]
           | 'haul' [ expression ]
           | 'quake' [ expression ]
           | 'should' expression block { 'or' 'should' expression block } [ 'otherwise' block ]
           | 'dig' 'while' expression block
           | 'mine' 'each' name [ ',' name ] 'in' expression block
           | 'bail' | 'onward'
           | 'brace' block 'crumble' [ name ] block
           | unearth
           | expression

declaration = ( 'carve' name [ '=' expression ] )
            | ( 'bedrock' name '=' expression )
            | ( 'forge' name forge_rest )
            | ( 'crew' name [ 'of' expression ] '{' { 'forge' name forge_rest } '}' )

forge_rest = '(' [ param { ',' param } ] ')' ( block | '=>' expression )
param      = name [ '=' expression ]

unearth    = 'unearth' source [ 'as' name ]
           | 'unearth' '{' name [ 'as' name ] { ',' name [ 'as' name ] } '}' 'from' source
source     = text | name          (* a name means a built-in tunnel *)
```

## Expressions

```
expression = assignment
assignment = fallback [ ( '=' | '+=' | '-=' | '*=' | '/=' ) assignment ]
fallback   = either { '??' either }
either     = both { 'or' both }
both       = negation { 'and' negation }
negation   = 'not' negation | equality
equality   = compare { ( 'is' [ 'not' ] | '==' | '!=' ) compare }
compare    = range { ( '<' | '>' | '<=' | '>=' ) range }
range      = sum [ 'to' sum [ 'by' sum ] ]
sum        = product { ( '+' | '-' ) product }
product    = unary { ( '*' | '/' | '%' ) unary }
unary      = '-' unary | power
power      = postfix [ '**' unary ]
postfix    = primary { '.' name | '?.' name | '[' expression ']' | '(' [ args ] ')' }
args       = expression { ',' expression } [ ',' ]

primary    = number | text | 'aye' | 'nay' | 'hollow' | name | 'my' | 'kin'
           | '(' expression ')'
           | '[' [ expression { ',' expression } [ ',' ] ] ']'
           | '{' [ entry { ',' entry } [ ',' ] ] '}'
           | 'forge' forge_rest
           | 'hire' postfix
entry      = ( name | keyword | text | number ) ':' expression
           | '[' expression ']' ':' expression     (* a worked-out key *)
           | name                                  (* short for name: name *)
```

The left side of an assignment must be a name, a `.field` or a `[slot]`.
