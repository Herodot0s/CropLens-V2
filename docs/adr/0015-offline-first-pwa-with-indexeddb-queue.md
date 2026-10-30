# Offline-First PWA with IndexedDB Queue

Filipino farmers frequently diagnose crop damage in rural fields devoid of active cellular connectivity. We decided to structure the mobile web client as an offline-first Progressive Web App (PWA) that caches UI resources and localized guides via a Service Worker, storing offline leaf captures in an IndexedDB Pending Diagnosis Queue. Captured images sync automatically with the FastAPI inference service when network connectivity is detected, ensuring uninterrupted usability across remote farm sites.
