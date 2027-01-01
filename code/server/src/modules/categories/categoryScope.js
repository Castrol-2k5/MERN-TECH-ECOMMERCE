import { Category } from './category.model.js';

// Load the hierarchy once per request, even when several offers target different roots.
export async function loadCategoryScope(session) {
  const rows = await Category.find({ parentId: { $ne: null }, isActive: true })
    .select('_id parentId').session(session).lean();
  const children = new Map();
  for (const { _id, parentId } of rows) {
    const key = String(parentId);
    if (!children.has(key)) children.set(key, []);
    children.get(key).push(_id);
  }

  return (roots) => {
    const scope = new Map(roots.map((id) => [String(id), id]));
    // Map iteration also visits newly added keys. Deduplication stops cycles.
    for (const key of scope.keys()) {
      for (const child of children.get(key) || []) scope.set(String(child), child);
    }
    return [...scope.values()];
  };
}
