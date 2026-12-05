# Organizations module

This module's persisted data model and integration boundaries are defined in the API source. Tenant ownership is represented by `organizationId`. Mutations must be performed through services using MongoDB sessions, audited, permission-checked, and represented in the journal before they are considered financially posted. HTTP workflows for this module are not yet exposed.
