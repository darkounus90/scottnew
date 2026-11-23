CREATE TABLE whatsapp_config (
 id boolean PRIMARY KEY DEFAULT true CHECK (id),
 enabled boolean NOT NULL DEFAULT false,
 greeting text NOT NULL CHECK (char_length(btrim(greeting)) BETWEEN 1 AND 1000),
 handoff_message text NOT NULL CHECK (char_length(btrim(handoff_message)) BETWEEN 1 AND 1000),
 business_hours text NOT NULL DEFAULT '' CHECK (char_length(business_hours) <= 500),
 updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO whatsapp_config (id, greeting, handoff_message)
VALUES (true, '¡Hola! Soy el asistente de El Pedalazo. ¿Qué bicicleta o accesorio estás buscando?', 'Te pondré en contacto con una persona del equipo para continuar tu consulta.');
