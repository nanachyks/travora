-- The documents bucket accepted any MIME type. The client now sniffs magic
-- bytes before upload (src/lib/fileValidation.ts), but that check runs in the
-- browser and a caller with the anon key can bypass it entirely by calling
-- storage directly. This is the server-side half.
--
-- Not a complete defence on its own either: Storage validates the declared
-- content type, which the uploader controls. It closes the trivial path
-- (upload anything at all) rather than the determined one, which is why the
-- byte-level check exists on the client as well.
--
-- image/jpg is included alongside image/jpeg because some clients still send
-- the non-standard form and rejecting a legitimate photo would be worse than
-- accepting a second spelling of the same type.
update storage.buckets
set allowed_mime_types = array['application/pdf', 'image/png', 'image/jpeg', 'image/jpg']
where id = 'documents';
