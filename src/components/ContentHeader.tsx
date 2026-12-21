import { useMemo } from "react";
import { useApp } from "../store";
import { ALL_CATEGORY_ID, FAVORITES_CATEGORY_ID } from "../types";
import { sameNameKey } from "../util";

/** 主视图的上下文头部：当前集合、条目数与筛选计数（参考 DawnUI · Filter Counts）。 */
export function ContentHeader() {
  const {
    data,
    categories,
    selectedCategoryId,
    visibleItems,
    searchQuery,
    selectCategory,
    setSearchQuery,
  } = useApp();
  const category = categories.find((entry) => entry.id === selectedCategoryId);
  const favorites = selectedCategoryId === FAVORITES_CATEGORY_ID;
  const all = selectedCategoryId === ALL_CATEGORY_ID;

  const title = favorites ? "收藏夹" : all ? "全部条目" : (category?.name ?? "全部条目");
  const eyebrow = searchQuery ? "搜索结果" : favorites ? "Favorites" : all ? "Library" : "Category";

  const { visibleTotal, favoriteTotal } = useMemo(() => {
    const names = new Set<string>();
    const favoriteNames = new Set<string>();
    for (const item of data.items) {
      if (item.hidden) continue;
      const key = sameNameKey(item.name);
      names.add(key);
      if (item.favorite) favoriteNames.add(key);
    }
    return { visibleTotal: names.size, favoriteTotal: favoriteNames.size };
  }, [data.items]);

  const choose = (id: string) => {
    setSearchQuery("");
    selectCategory(id);
  };

  return (
    <header className="content-head">
      <div className="content-head-main">
        <span className="content-eyebrow">{eyebrow}</span>
        <h1 className="content-title">{title}</h1>
      </div>
      <div className="content-meta">
        {searchQuery ? <span className="content-query">“{searchQuery}”</span> : null}
        <div className="content-filter-counts" aria-label="筛选计数">
          <button
            type="button"
            className={`content-filter-count${all ? " is-active" : ""}`}
            aria-pressed={all}
            onClick={() => choose(ALL_CATEGORY_ID)}
          >
            全部 <b>{visibleTotal}</b>
          </button>
          <button
            type="button"
            className={`content-filter-count${favorites ? " is-active" : ""}`}
            aria-pressed={favorites}
            onClick={() => choose(FAVORITES_CATEGORY_ID)}
          >
            收藏 <b>{favoriteTotal}</b>
          </button>
        </div>
        <span className="content-count">{visibleItems.length} 个条目</span>
      </div>
    </header>
  );
}
