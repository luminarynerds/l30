#!/bin/bash
cd /opt/l30/frontend
export NODE_ENV=test
/opt/l30/frontend/node_modules/.bin/vitest run --reporter=verbose
