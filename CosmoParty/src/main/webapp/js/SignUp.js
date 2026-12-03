const characterImage =
    document.getElementById("characterImage");

const colorRadios =
    document.querySelectorAll(
        'input[name="avatarColor"]'
    );

const contextPath =
    "/" + window.location.pathname.split('/')[1];

let selectedColor = null;

colorRadios.forEach(function(radio){

    radio.addEventListener("change", function(){

        selectedColor = Number(radio.value);

        let imagePath = "";

        switch(radio.value){

            case "1":
                imagePath = contextPath + "/img/red.png";
                break;

            case "2":
                imagePath = contextPath + "/img/orange.png";
                break;

            case "3":
                imagePath = contextPath + "/img/yellow.png";
                break;

            case "4":
                imagePath = contextPath + "/img/green.png";
                break;

            case "5":
                imagePath = contextPath + "/img/lightgreen.png";
                break;

            case "6":
                imagePath = contextPath + "/img/mint.png";
                break;

            case "7":
                imagePath = contextPath + "/img/sky.png";
                break;

            case "8":
                imagePath = contextPath + "/img/blue.png";
                break;

            case "9":
                imagePath = contextPath + "/img/purple.png";
                break;

            case "10":
                imagePath = contextPath + "/img/pink.png";
                break;
        }

        characterImage.src = imagePath;
        characterImage.style.display = "block";
    });
});

document.getElementById("registerBtn")
.addEventListener("click", async function() {

    const name =
        document.getElementById("playerName")
        .value.trim();

    const password =
        document.getElementById("password")
        .value;

    const confirmPassword =
        document.getElementById("confirmPassword")
        .value;

    document.getElementById("nameError").textContent = "";
    document.getElementById("passwordError").textContent = "";
    document.getElementById("passwordMatchError").textContent = "";
    document.getElementById("colorError").textContent = "";

    let valid = true;

    if(name === ""){
        document.getElementById("nameError").textContent =
            "プレイヤー名を入力してください";
        valid = false;
    }

    if(password === ""){
        document.getElementById("passwordError").textContent =
            "パスワードを入力してください";
        valid = false;
    }

    if(confirmPassword === ""){
        document.getElementById("passwordMatchError").textContent =
            "再入力してください";
        valid = false;
    }
    else if(password !== confirmPassword){
        document.getElementById("passwordMatchError").textContent =
            "パスワードが一致しません";
        valid = false;
    }

    if(selectedColor === null){
        document.getElementById("colorError").textContent =
            "カラーを選択してください";
        valid = false;
    }

    if(!valid){
        return;
    }

    const userData = new URLSearchParams();

    userData.append("playerName", name);
    userData.append("password", password);
    userData.append("color", selectedColor);

    try{

        const response = await fetch(
            document.getElementById("registerBtn").dataset.url,
            {
                method: "POST",
                headers: {
                    "Content-Type":
                    "application/x-www-form-urlencoded"
                },
                body: userData.toString()
            }
        );

        if(!response.ok){
            throw new Error(
                "HTTPエラー：" + response.status
            );
        }

        const result = await response.json();

        if(result.success){
            alert("登録成功");
        }
        else{
            alert(result.message || "登録失敗");
        }

    }
    catch(error){
        console.error(error);
        alert("サーバー接続エラー");
    }

});