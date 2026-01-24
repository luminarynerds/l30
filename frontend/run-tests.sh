#!/bin/bash
cd /opt/lsc/frontend
export NODE_ENV=test
/opt/lsc/frontend/node_modules/.bin/vitest run --reporter=verbose
