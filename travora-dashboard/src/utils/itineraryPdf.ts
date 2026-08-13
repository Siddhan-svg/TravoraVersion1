import { jsPDF } from "jspdf";
import { TimelineBooking } from "../components/ActiveJourneyTimeline";

export const exportItineraryToPdf = (bookings: TimelineBooking[], totalSpent: number) => {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const PAGE_WIDTH = 210;
  const PAGE_HEIGHT = 297;
  const MARGIN = 18;
  const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

  let y = 18;
  let pageCount = 1;

  // Helper: Draw elegant header on each page
  const drawPageHeader = (pageNum: number) => {
    // Top border accent bar
    doc.setFillColor(16, 185, 129); // Vibrant Emerald
    doc.rect(0, 0, PAGE_WIDTH, 4, "F");

    // Header branding
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(16, 185, 129);
    doc.text("TRAVORA TRAVEL INTELLIGENCE", MARGIN, 12, { charSpace: 1.5 });

    doc.setFont("Helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184); // Slate 400
    doc.text(`OFFLINE ITINERARY COMPANION  •  PAGE ${pageNum}`, PAGE_WIDTH - MARGIN, 12, { align: "right" });

    // Thin elegant dividing light line
    doc.setDrawColor(241, 245, 249); // Slate 100
    doc.setLineWidth(0.5);
    doc.line(MARGIN, 15, PAGE_WIDTH - MARGIN, 15);
  };

  // Draw the initial cover branding header section
  drawPageHeader(pageCount);
  y = 24;

  // Primary Document Title
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(15, 23, 42); // Slate 900
  doc.text("Active Journey Chronology", MARGIN, y);
  y += 6;

  // Subtitle
  doc.setFont("Helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139); // Slate 500
  doc.text("Your comprehensive offline companion for Cyclades & Athens transit log", MARGIN, y);
  y += 10;

  // Overview info panel card
  doc.setFillColor(248, 250, 252); // Slate 50
  doc.roundedRect(MARGIN, y, CONTENT_WIDTH, 22, 3, 3, "F");
  doc.setDrawColor(226, 232, 240); // Slate 200
  doc.setLineWidth(0.3);
  doc.roundedRect(MARGIN, y, CONTENT_WIDTH, 22, 3, 3, "D");

  // Inside the overview panel
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139); // Slate 500
  doc.text("DESTINATION TARGET", MARGIN + 6, y + 7);
  doc.text("CHRONOLOGY METRIC", MARGIN + 62, y + 7);
  doc.text("EXPORT STATED BUDGET", MARGIN + 124, y + 7);

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42); // Slate 900
  doc.text("Cyclades Premium Trip", MARGIN + 6, y + 14);
  doc.text(`${bookings.length} Booked Schedules`, MARGIN + 62, y + 14);
  
  doc.setFont("Helvetica", "bold");
  doc.setTextColor(16, 185, 129); // Emerald
  doc.text(`$${totalSpent.toLocaleString(undefined, { minimumFractionDigits: 2 })}`, MARGIN + 124, y + 14);

  y += 32;

  // Check if we need to loop timeline events
  bookings.forEach((booking, index) => {
    // Let's calculate height needed
    let cardHeight = 36;
    if (booking.extraDetails) cardHeight += 16;
    if (booking.extraDetails?.climateHint) {
      const splitTip = doc.splitTextToSize(`Expert Advisory: ${booking.extraDetails.climateHint}`, CONTENT_WIDTH - 12);
      cardHeight += (splitTip.length * 4) + 2;
    }

    // Wrap page if we exceed standard text height
    if (y + cardHeight > 275) {
      doc.addPage();
      pageCount++;
      drawPageHeader(pageCount);
      y = 24;
    }

    // Outer Card Container Box
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(241, 245, 249);
    doc.setLineWidth(0.4);
    doc.roundedRect(MARGIN, y, CONTENT_WIDTH, cardHeight - 4, 4, 4, "DF");

    // Indicator Day Circle on the left
    doc.setFillColor(15, 23, 42); // Dark Navy Blue Background for Day
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(255, 255, 255);
    doc.roundedRect(MARGIN + 5, y + 4, 15, 8, 1.5, 1.5, "F");
    doc.text(`DAY ${booking.day}`, MARGIN + 7, y + 10);

    // Emoji icon and Travel Type Title
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    const categoryUpper = (booking.emoji + "  " + booking.type.toUpperCase());
    doc.text(categoryUpper, MARGIN + 24, y + 10);

    // Confirmation lock code (right-aligned)
    if (booking.confirmationCode) {
      doc.setFillColor(241, 245, 249); // slate-100
      doc.roundedRect(PAGE_WIDTH - MARGIN - 32, y + 4, 27, 6, 1, 1, "F");
      doc.setFont("Courier", "bold");
      doc.setFontSize(7.5);
      doc.setTextColor(51, 65, 85);
      doc.text(booking.confirmationCode, PAGE_WIDTH - MARGIN - 31, y + 8.2);
    }

    // Heading Title
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    // Draw truncated title if extremely long
    const titleText = booking.title.length > 55 ? booking.title.slice(0, 52) + "..." : booking.title;
    doc.text(titleText, MARGIN + 5, y + 18);

    // Booking description string
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(booking.desc, MARGIN + 5, y + 23);

    // Schedule Time slots and financial allocations
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);
    doc.text(`Time: ${booking.time}`, MARGIN + 5, y + 28);

    doc.setFont("Helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    const costString = `$${booking.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}`;
    doc.text(costString, PAGE_WIDTH - MARGIN - 5, y + 28, { align: "right" });

    // Status Ribbon (Booked, Boarding, Confirmed)
    let statusText = booking.status.toUpperCase();
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(6.5);
    if (statusText === "ACTIVE" || statusText === "CONFIRMED") {
      doc.setTextColor(16, 185, 129); // green
    } else if (statusText === "BOARDING") {
      doc.setTextColor(245, 158, 11); // orange
    } else {
      doc.setTextColor(14, 165, 233); // sky blue
    }
    doc.text(`[ STATUS: ${statusText} ]`, PAGE_WIDTH - MARGIN - 5, y + 10, { align: "right" });

    let runningY = y + 30;

    // Expand extra details if they exist in types
    if (booking.extraDetails) {
      // Thin slate divider
      doc.setDrawColor(241, 245, 249);
      doc.setLineWidth(0.3);
      doc.line(MARGIN + 5, runningY, PAGE_WIDTH - MARGIN - 5, runningY);
      runningY += 4;

      doc.setFont("Helvetica", "bold");
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      
      if (booking.type === "flight") {
        doc.text("CARRIER TRANSIT", MARGIN + 5, runningY);
        doc.text("ASSIGNED SEAT", MARGIN + 40, runningY);
        doc.text("TERMINAL", MARGIN + 75, runningY);
        doc.text("ESTIMATED DURATION", MARGIN + 110, runningY);

        doc.setFont("Helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(15, 23, 42);
        doc.text(booking.extraDetails.carrier || "N/A", MARGIN + 5, runningY + 4);
        doc.text(booking.extraDetails.seat || "TBD", MARGIN + 40, runningY + 4);
        doc.text(booking.extraDetails.gate || "TBD", MARGIN + 75, runningY + 4);
        doc.text(booking.extraDetails.duration || "N/A", MARGIN + 110, runningY + 4);
      } else {
        doc.text("RESERVED TIER LEVEL", MARGIN + 5, runningY);
        doc.text("LENGTH OF STAY", MARGIN + 55, runningY);
        doc.text("RECEPTION POLICY", MARGIN + 95, runningY);

        doc.setFont("Helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(15, 23, 42);
        doc.text(booking.extraDetails.roomType || "Standard Suite Room", MARGIN + 5, runningY + 4);
        doc.text(`${booking.extraDetails.nights || 1} Nights Stay`, MARGIN + 55, runningY + 4);
        doc.text(booking.extraDetails.checkIn || "Standard 15:00 Check-In", MARGIN + 95, runningY + 4);
      }
      runningY += 8;
    }

    // Draw climate tips / regional advisories
    if (booking.extraDetails?.climateHint) {
      doc.setFillColor(240, 253, 250); // Teal 50 bg
      doc.roundedRect(MARGIN + 5, runningY, CONTENT_WIDTH - 10, (doc.splitTextToSize(`Expert Advisory: ${booking.extraDetails.climateHint}`, CONTENT_WIDTH - 12).length * 4) + 1, 1.5, 1.5, "F");
      
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(7);
      doc.setTextColor(13, 148, 136); // Teal 600
      doc.text("TRAVORA INTELLIGENCE TIP •", MARGIN + 7, runningY + 3.5);

      doc.setFont("Helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(15, 118, 110); // Teal 700
      const splitTipText = doc.splitTextToSize(booking.extraDetails.climateHint, CONTENT_WIDTH - 50);
      doc.text(splitTipText, MARGIN + 46, runningY + 3.5);
    }

    y += cardHeight;
  });

  // Sticky document bottom footer with disclaimer
  if (y + 20 > 275) {
    doc.addPage();
    pageCount++;
    drawPageHeader(pageCount);
    y = 24;
  }

  y += 5;
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.4);
  doc.line(MARGIN, y, PAGE_WIDTH - MARGIN, y);
  y += 5;

  doc.setFont("Helvetica", "italic");
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184); // Slate 400
  doc.text("Generated by Travora travel companion offline services. Keep a copy on your mobile desktop files folder.", MARGIN, y);
  doc.text("Confirmed booking vouchers and gate allocations are subject to air traffic shifts.", MARGIN, y + 4);

  // Download PDF
  const filename = `Travora_Chronology_Itinerary_${new Date().toISOString().split("T")[0]}.pdf`;
  doc.save(filename);
};
