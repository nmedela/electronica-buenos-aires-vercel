-- Seeds idempotentes de catálogos oficiales de Electrónica Buenos Aires (PostgreSQL / Neon)

INSERT INTO equipments (id, title) VALUES
    (0, 'TV'),
    (1, 'Microondas'),
    (2, 'Equipo de audio'),
    (3, 'Hornito electrico'),
    (4, 'Horno microondas')
ON CONFLICT (id) DO NOTHING;

INSERT INTO status (id, title, icon, color) VALUES
    (0, 'Generado', 'access_time', 'orange'),
    (2, 'Devuelto', 'close', 'red'),
    (3, 'Entregado', 'check', 'green'),
    (4, 'Reclamo', 'error_outline', 'orange'),
    (5, 'Reclamo entregado', 'done_outline', 'green'),
    (6, 'Reclamo devuelto', 'highlight_off', 'brown')
ON CONFLICT (id) DO NOTHING;
