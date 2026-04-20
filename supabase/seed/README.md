# BabyBloom Content Seed Data

This directory contains the initial seed data for the BabyBloom content library.

## Current seed counts (development)
- Activities: ~20
- Meals: ~20
- Milestone templates: ~30
- Journal prompts: ~20
- Journal templates: ~8

## Target counts (launch)
- Activities: ~350
- Meals: ~390
- Milestone templates: ~80-100
- Journal prompts: ~50-80
- Journal templates: ~10-15

## How to seed

1. Run `supabase/schema.sql` in the Supabase SQL Editor
2. Run `supabase/rls.sql` in the Supabase SQL Editor
3. Import each JSON file into its corresponding table via the Supabase dashboard (Table Editor > Import)
