export function IconoBarra({ nombre }) {
  return (
    <svg
      className="plab-tool__dibujo"
      data-icono={nombre}
      aria-hidden="true"
      viewBox="0 0 36 36"
      fill="none"
      stroke="#483526"
      strokeWidth="1.8"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {nombre === 'estanteria' ? (
        <>
          <path fill="#79a394" d="M5 8h6v21H5z" />
          <path fill="#e9b86c" d="M11 5h6v24h-6z" />
          <path fill="#cc7658" d="m18 10 5-2 7 19-5 2z" />
          <path d="M3 30h30M6 13h4m2-3h4m-4 14h4m5-9 3-1" />
        </>
      ) : nombre === 'pincel' ? (
        <>
          <path fill="#e7ac5d" d="M16 17 27 5c3-3 6 0 4 3L20 21z" />
          <path fill="#fff3cf" d="m12 21 4-5 5 5-5 4z" />
          <path fill="#ce7857" d="M17 25c-1 6-8 7-14 4 5-2 2-8 9-9z" />
          <path d="m22 11 3 3" />
        </>
      ) : (
        <>
          <rect x="5" y="5" width="11" height="11" rx="3" fill="#79a394" />
          <rect x="20" y="5" width="11" height="11" rx="3" fill="#e9b86c" />
          <rect x="5" y="20" width="11" height="11" rx="3" fill="#cc7658" />
          <rect x="20" y="20" width="11" height="11" rx="3" fill="#fff6da" />
        </>
      )}
    </svg>
  );
}
