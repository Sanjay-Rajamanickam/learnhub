#!/bin/bash
curl -s -u admin:admin -X POST localhost:3001/api/annotations -H 'Content-Type: application/json' -d "{\"text\":\"Deploy $1 ($2)\",\"tags\":[\"deploy\",\"$1\"]}"