{activeTab !== 'banners' && activeTab !== 'notifications' && activeTab !== 'partners' && (
  <button
    type="button"
    className={`${styles.nomadActionBtn} ${isFilterOpen ? styles.nomadActionBtnActive : ''}`}
    onClick={onToggleFilter}
    title="Filter Panel"
  >
    <FilterIcon width={18} height={18} stroke={isFilterOpen ? '#ffffff' : '#888888'} />
  </button>
)}
