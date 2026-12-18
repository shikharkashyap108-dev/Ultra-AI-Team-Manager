# V1 to V2 Local Workspace Migration

V2 adds multiple project workspaces and per-project handover history. On first V2 startup, if no V2 workspace record exists, the app reads the prior V1 IndexedDB/localStorage keys (`tasks`, `workers`, `memory`, `files`) and moves their current contents in memory into a default project called **My First Project**. The next save writes the combined V2 workspace object.

The old records are not deleted by the migration. Export a V1 JSON backup before updating where practical. V1 backup files remain importable; their single workspace is restored as **Imported V1 Project**. V2 backups contain all active and archived projects, each project's data, shared worker profiles and handover history.

If the browser has cleared both IndexedDB and localStorage, the app cannot recover the local-only V1 data.