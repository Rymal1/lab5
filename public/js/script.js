// Quote Finder - shows the author's info in a modal when their name is clicked

let authorLinks = document.querySelectorAll(".authorLink");
for (let link of authorLinks) {
  link.addEventListener("click", getAuthorInfo);
}

async function getAuthorInfo(event) {
  event.preventDefault();

  var myModal = new bootstrap.Modal(document.getElementById('authorModal'));
  myModal.show();

  let authorInfo = document.querySelector("#authorInfo");
  let modalTitle = document.querySelector("#authorModalLabel");
  modalTitle.textContent = "Author Information";
  authorInfo.innerHTML = "<p>Loading...</p>";

  try {
    let response = await fetch(`/api/author/${this.id}`);
    let data = await response.json();
    let author = data[0];

    modalTitle.textContent = `${author.firstName} ${author.lastName}`;
    authorInfo.innerHTML = `
      <div class="author-details">
        <img src="${author.portrait}" alt="${author.firstName} ${author.lastName}" id="authorPic">
        <div>
          <p><strong>Born:</strong> ${author.birthDate}</p>
          <p><strong>Died:</strong> ${author.deathDate || "Still living"}</p>
          <p><strong>Sex:</strong> ${author.sex == "F" ? "Female" : "Male"}</p>
          <p><strong>Profession:</strong> ${author.profession}</p>
          <p><strong>Country:</strong> ${author.country}</p>
        </div>
      </div>
      <p class="bio">${author.biography.trim()}</p>
    `;

    // some of the picture links are old, so hide the picture if it doesn't load
    document.querySelector("#authorPic").addEventListener("error", function () {
      this.style.display = "none";
    });
  } catch (err) {
    authorInfo.innerHTML = "<p class='text-danger'>Couldn't load this author's info, try again.</p>";
  }
}
