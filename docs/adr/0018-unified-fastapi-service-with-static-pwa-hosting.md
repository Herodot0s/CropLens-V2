# Unified FastAPI Service with Static PWA Hosting

Deploying separate microservice containers for Python inference and static web hosting adds orchestration overhead to a proof-of-concept research deliverable. We decided to combine the inference REST endpoints (`/api/predict`, `/api/health`) and the static Progressive Web Application asset hosting within a single FastAPI application. This simplifies local deployment, reduces process memory overhead, and allows agricultural technicians to launch the entire system with a single execution command.
