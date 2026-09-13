# Database Update Required

To support the new **Notes** and **Rating** fields, you need to add two new columns to your `games` table in Supabase. 

Go to your Supabase Dashboard -> **SQL Editor** and run the following command:

```sql
ALTER TABLE games
ADD COLUMN notes TEXT DEFAULT NULL,
ADD COLUMN rating NUMERIC(3, 1) DEFAULT NULL;
```

*Note: `NUMERIC(3, 1)` safely stores numbers like `4.5` or `5.0`. Both columns are completely optional, meaning your existing game entries will remain perfectly intact.*
