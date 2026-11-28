-- PostgreSQL 17+ restricts search_path during index maintenance. Capture the
-- application schema for nested calls, including installations already on 014.
ALTER FUNCTION jot_document_text(jsonb) SET search_path FROM CURRENT;
ALTER FUNCTION jot_search_document(jsonb) SET search_path FROM CURRENT;
