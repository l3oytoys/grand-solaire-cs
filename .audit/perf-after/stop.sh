#!/bin/bash
pkill -f "wrangler dev --local --port $1" ; pkill -f "workerd.*$1" ; sleep 1; true
