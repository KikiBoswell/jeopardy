// categories is the main data structure for the app; it looks like this:

//  [
//    { title: "Math",
//      clues: [
//        {question: "2+2", answer: 4, showing: null},
//        {question: "1+1", answer: 2, showing: null}
//        ...
//      ],
//    },
//    { title: "Literature",
//      clues: [
//        {question: "Hamlet Author", answer: "Shakespeare", showing: null},
//        {question: "Bell Jar Author", answer: "Plath", showing: null},
//        ...
//      ],
//    },
//    ...
//  ]

let categories = [];
/** Get NUM_CATEGORIES random category from API.
 *
 * Returns array of category ids
 */

const NUM_CATEGORIES = 6;
const NUM_QUESTIONS_PER_CAT = 5;

/** Return object with data about a category:
 *
 *  Returns { title: "Math", clues: clue-array }
 *
 * Where clue-array is:
 *   [
 *      {question: "Hamlet Author", answer: "Shakespeare", showing: null},
 *      {question: "Bell Jar Author", answer: "Plath", showing: null},
 *      ...
 *   ]
 */
async function getCategoryIds() {
  //Fetch 100 categories so theres enough to pick from
  const res = await axios.get(
    `https://rithm-jeopardy.herokuapp.com/api/categories?count=100`,
  );
  // Randomly pick 6 unique categories using lodash

  const randomCats = _.sampleSize(res.data, NUM_CATEGORIES);

  //Return the ids as an array

  return randomCats.map((cat) => cat.id);
}

async function getCategory(catId) {
  //Fetch the full category data from the API using the category ID
  const res = await axios.get(
    `https://rithm-jeopardy.herokuapp.com/api/category?id=${catId}`,
  );

  const category = res.data; //storing data as a constant

  //Take the first five clues and format the clues the way the game expects

  const clues = category.clues.slice(0, NUM_QUESTIONS_PER_CAT).map((clue) => ({
    question: clue.question,
    answer: clue.answer,
    showing: null,
  }));
  //Return the formatted category object
  return {
    title: category.title,
    clues: clues,
  };
}

/** Fill the HTML table#jeopardy with the categories & cells for questions.
 *
 * - The <thead> should be filled w/a <tr>, and a <td> for each category
 * - The <tbody> should be filled w/NUM_QUESTIONS_PER_CAT <tr>s,
 *   each with a question for each category in a <td>
 *   (initally, just show a "?" where the question/answer would go.)
 *
 *
 */

async function fillTable() {
  //If categories array is empty do nothing

  if (categories.length === 0) {
    console.log("Waiting for categories to load");

    return;
  }
  //Find the table it it already exists
  let table = $("#jeopardy");
  //Creating table if it doesnt exist yet
  if (table.length === 0) {
    table = $("<table>").attr("id", "jeopardy");
    $("body").append(table);
  }

  //Clear any old content for when restarting the game

  table.empty();

  //Create the header

  const thead = $("<thead>"); //Create top section of the table
  const headerRow = $("<tr>"); //Create one row for all the category titles

  //Go through each of the 6 categories

  for (let cat of categories) {
    const th = $("<th>").text(cat.title.toUpperCase()); //Create a title cell
    headerRow.append(th); //Add title to the row
  }
  thead.append(headerRow); //Put the row inside <thead>
  table.append(thead); //Put <thead> inside the table

  // Create the actual clues

  const tbody = $("<tbody>");

  //Create five rows for each clue
  for (let row = 0; row < NUM_QUESTIONS_PER_CAT; row++) {
    const newRow = $("<tr>"); //Create new horizontal row

    //Inside each row create 6 cells, one for each category

    for (let col = 0; col < NUM_CATEGORIES; col++) {
      const cell = $("<td>") //Create one clue cell
        .addClass("clue") //Give a class to style later on
        .attr("data-category", col) //Identifier to know what category the cell belongs to
        .attr("data-clue", row) //Identifier to know what number of cell it is (0 to 4)
        .text("?"); //Intially it shows "?" at the beginning

      newRow.append(cell); //Add cell to current row
    }
    tbody.append(newRow); //Add row to table
  }
  table.append(tbody); //Add <tbody> to <table>
}

/** Handle clicking on a clue: show the question or answer.
 *
 * Uses .showing property on clue to determine what to show:
 * - if currently null, show question & set .showing to "question"
 * - if currently "question", show answer & set .showing to "answer"
 * - if currently "answer", ignore click
 * */
function handleClick(evt) {
  //Get cell that has been clciked on
  const cell = $(evt.target);
  //If the cell is not a clue cell ignore
  if (!cell.hasClass("clue")) return;
  //Read the positon of the clue cell from the fillTable() attributes
  const catIndex = parseInt(cell.attr("data-category"));
  const clueIndex = parseInt(cell.attr("data-clue"));
  //Get the actual clue object
  const clue = categories[catIndex].clues[clueIndex];
  //Decide what to do based on the current state of the clue
  if (clue.showing === null) {
    //Show question after firt click
    cell.text(clue.question);
    clue.showing = "question";
    cell.addClass("question");
    //Show answer in bold after second click
  } else if (clue.showing === "question") {
    cell.html(`<strong>${clue.answer}</strong>`);
    clue.showing = "answer";
    cell.addClass("answer");
  }
}

// function handleClick(evt) {
//   console.log("CLICK DETECTED on any element!");
//   console.log("Target element:", evt.target);
//   console.log("Has .clue class?", $(evt.target).hasClass("clue"));
// }

/** Wipe the current Jeopardy board, show the loading spinner,
 * and update the button used to fetch data.
 */

function showLoadingView() {
  $("#jeopardy").hide(); //Wipe the current board

  //Show a simple loading message

  if ($("#loading").length === 0) {
    $("<div>")
      .attr("id", "loading")
      .text("Loading new Jeopardy board...")
      .css({
        "font-size": "2rem",
        color: "#ffcc00",
        margin: "60px 0",
        "text-align": "center",
      })
      .appendTo("body");
  } else {
    $("#loading").show();
  }
}

/** Remove the loading spinner and update the button used to fetch data. */

function hideLoadingView() {
  $("#loading").hide(); //Hide laoding message
  $("#jeopardy").show(); //Show the game board
}

/** Start game:
 *
 * - get random category Ids
 * - get data for each category
 * - create HTML table
 * */

async function setupAndStart() {
  //Show loading state

  showLoadingView();

  //Reset category array for a fresh start
  categories = [];
  //Get 6 random category IDs

  const catIds = await getCategoryIds();

  //Fetch the full data

  for (let id of catIds) {
    const catData = await getCategory(id);
    categories.push(catData);
  }
  //Build the visual game board

  await fillTable();

  //Hide loading message and show the board

  hideLoadingView();
}

/** On click of start / restart button, set up game. */

// TODO

/** On page load, add event handler for clicking clues */

// TODO

function setupButton() {
  const button = $("<button>").attr("id", "restart").text("Start Game").css({
    "margin-top": "30px",
    padding: "15px 40px",
    "font-size": "1.5rem",
    "background-color": "#28a200",
    color: "white",
    border: "none",
    "border-radius": "8px",
    cursor: "pointer",
  });
  //Change button's text after first click

  button.on("click", function () {
    button.text("Restart Game");
    setupAndStart();
  });
  $("body").append(button);
}
$(document).ready(function () {
  // Set up click handler for clues on the board
  $(document).on("click", ".clue", handleClick);

  // Create the button
  setupButton();
});
