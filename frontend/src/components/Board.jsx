// Columns of cards by application status
export default function Board({ applications, renderCard, emptyText }) {
  return (
    <div className="board">
      {["Pending", "Approved", "Rejected"].map((status) => {
        const items = applications.filter((a) => a.status === status);
        return (
          <section key={status} className="column" aria-label={status}>
            <h2><i className={`mark ${status.toLowerCase()}`} />{status} <span className="dim">{items.length}</span></h2>
            {items.length ? items.map(renderCard) : <p className="dim column-empty">{emptyText[status]}</p>}
          </section>
        );
      })}
    </div>
  );
}
