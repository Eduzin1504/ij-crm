-- Organograma 2026.1: cargos que faltavam em Projetos, Vendas, Marketing e ADM-FIN (só posições,
-- sem pessoas). G&G, Presidência e VP já batem com a estrutura inicial (20261105120000_gg_equipe).
-- Aditiva e idempotente: pula a posição se já existe uma com o mesmo nome na mesma área (criada
-- pela tela /membros/estrutura, por exemplo); a liderança é achada pelo nome dentro da área.

INSERT INTO "posicao" ("id", "nome", "area_id", "cargo_id", "lideranca_id")
SELECT v.id, v.nome, v.area_id, v.cargo_id,
       (SELECT p.id FROM "posicao" p
         WHERE p.area_id = v.lider_area AND lower(trim(p.nome)) = lower(v.lider_nome)
         ORDER BY p.ativo DESC, p.id LIMIT 1)
FROM (VALUES
  ('pos_dev_fullstack',     'Desenvolvedor Full-Stack',          'org_projetos',  'cargo_membro',   'org_projetos',  'Scrum Master'),
  ('pos_exec_inbound',      'Executivo Inbound',                 'org_vendas',    'cargo_membro',   'org_vendas',    'Diretoria de Vendas'),
  ('pos_exec_outbound',     'Executivo Outbound',                'org_vendas',    'cargo_membro',   'org_vendas',    'Diretoria de Vendas'),
  ('pos_cs_outbound',       'CS + Executivo Outbound',           'org_vendas',    'cargo_membro',   'org_vendas',    'Diretoria de Vendas'),
  ('pos_social_media',      'Social Media',                      'org_marketing', 'cargo_membro',   'org_marketing', 'Diretoria de Marketing'),
  ('pos_designer',          'Designer',                          'org_marketing', 'cargo_membro',   'org_marketing', 'Diretoria de Marketing'),
  ('pos_ger_institucional', 'Gerência Institucional (+ Selo EJ)', 'org_admfin',   'cargo_gerente',  'org_admfin',    'Diretoria de ADM-FIN'),
  ('pos_ger_financeira',    'Gerência Financeira',               'org_admfin',    'cargo_gerente',  'org_admfin',    'Diretoria de ADM-FIN'),
  ('pos_ger_contratos',     'Gerência de Contratos',             'org_admfin',    'cargo_gerente',  'org_admfin',    'Diretoria de ADM-FIN')
) AS v(id, nome, area_id, cargo_id, lider_area, lider_nome)
WHERE NOT EXISTS (SELECT 1 FROM "posicao" p WHERE p.area_id = v.area_id AND lower(trim(p.nome)) = lower(v.nome))
ON CONFLICT ("id") DO NOTHING;

-- Separado: as lideranças (Gerência Financeira, Gerência de Contratos) têm de existir antes.
INSERT INTO "posicao" ("id", "nome", "area_id", "cargo_id", "lideranca_id")
SELECT v.id, v.nome, 'org_admfin', 'cargo_analista',
       (SELECT p.id FROM "posicao" p
         WHERE p.area_id = 'org_admfin' AND lower(trim(p.nome)) = lower(v.lider_nome)
         ORDER BY p.ativo DESC, p.id LIMIT 1)
FROM (VALUES
  ('pos_an_financeiro', 'Analista Financeiro',    'Gerência Financeira'),
  ('pos_an_contratos',  'Analista de Contratos',  'Gerência de Contratos')
) AS v(id, nome, lider_nome)
WHERE NOT EXISTS (SELECT 1 FROM "posicao" p WHERE p.area_id = 'org_admfin' AND lower(trim(p.nome)) = lower(v.nome))
ON CONFLICT ("id") DO NOTHING;
