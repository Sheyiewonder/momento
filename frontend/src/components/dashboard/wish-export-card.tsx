
type WishExportCardProps = {
  senderName: string;
  celebrantName: string;
  occasionTitle: string;
  message: string;
  date: string;
};

export default function WishExportCard({
  senderName,
  celebrantName,
  occasionTitle,
  message,
  date,
}: WishExportCardProps) {
  return (
    <div
      style={{
        width: "600px",
        minHeight: "800px",
        height: "auto",
        padding: "58px",
        background: "#FFFFFF",
        color: "#343A40",
        fontFamily: "Arial, sans-serif",
        display: "flex",
        flexDirection: "column",
        boxSizing: "border-box",
        border: "1px solid #E8EAEC",
      }}
    >
      {/* Brand header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderBottom: "1px solid #E8EAEC",
          paddingBottom: "24px",
        }}
      >
        <span
          style={{
            fontSize: "30px",
            fontWeight: 700,
            letterSpacing: "-1px",
            color: "#343A40",
          }}
        >
          momento<span style={{ color: "#AEB4BC" }}>.</span>
        </span>

        <span
          style={{
            fontSize: "10px",
            letterSpacing: "3px",
            color: "#737B84",
            textTransform: "uppercase",
          }}
        >
          A special memory
        </span>
      </div>

      {/* Occasion */}
      <div style={{ marginTop: "70px" }}>
        <p
          style={{
            fontSize: "11px",
            letterSpacing: "3px",
            textTransform: "uppercase",
            color: "#AEB4BC",
            marginBottom: "18px",
          }}
        >
          {celebrantName}'s
        </p>

        <h2
          style={{
            fontSize: "28px",
            lineHeight: 1.35,
            fontWeight: 600,
            color: "#343A40",
            margin: 0,
            overflowWrap: "anywhere",
            whiteSpace: "pre-wrap",
          }}
        >
          {occasionTitle}
        </h2>
      </div>

      {/* Wish message */}
      <div
        style={{
          marginTop: "48px",
          padding: "32px",
          background: "#F8F9FA",
          borderRadius: "18px",
          border: "1px solid #E8EAEC",
        }}
      >
        <p
          style={{
            fontSize: "18px",
            lineHeight: 1.9,
            whiteSpace: "pre-wrap",
            overflowWrap: "anywhere",
            color: "#343A40",
            margin: 0,
          }}
        >
          {message}
        </p>
      </div>

      {/* Sender details */}
      <div style={{ marginTop: "35px" }}>
        {/* <p
          style={{
            fontSize: "11px",
            color: "#AEB4BC",
            letterSpacing: "2px",
            textTransform: "uppercase",
            marginBottom: "10px",
          }}
        >
          With love,
        </p> */}

        <p
          style={{
            fontSize: "23px",
            fontWeight: 600,
            color: "#343A40",
            margin: 0,
            overflowWrap: "anywhere",
          }}
        >
          {senderName}
        </p>

        <p
          style={{
            fontSize: "12px",
            color: "#737B84",
            marginTop: "10px",
          }}
        >
          {date}
        </p>
      </div>

      {/* Footer */}
      <div
        style={{
          marginTop: "40px",
          borderTop: "1px solid #E8EAEC",
          paddingTop: "20px",
          fontSize: "11px",
          color: "#AEB4BC",
          textAlign: "center",
        }}
      >
        Every moment deserves to be remembered.
      </div>
    </div>
  );
}
