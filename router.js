const hash = window.location.hash;
const uiEntrar = `
    <br><br><br>
    <h3>POR FAVOR<br>INSIRA UM NOME</h3><br>
    <br>
    <input type="text" placeholder="NOME" class="form-control" id="nome-mesa">
    <button class="form-control btn btn-danger hvr-bounce-out botao" onclick="Requests.usarMesa()">USAR MESA</button><br>
    <button class="form-control btn btn-outline-danger hvr-bounce-out" style="border-radius: 0;" onclick='Funcoes.verApenasMenu()'>VER APENAS O MENU</button>
    <br><br>
`;
const uiMenu = `
   <div id="render">

        
    </div>
`;
const uiSimples = `
   <div id="render">

        <h1>AbrirCamara</h1>
    </div>
`;

const route = (event) => {
    event = event || window.event;
    event.preventDefault();
    window.history.pushState({}, "", event.target.href);
    handleLocation();
}

const vaiTela = (route) => {

    window.history.pushState({}, "", route);
    handleLocation();
}


const anima = () => {
    setInterval(function () {
        var itens = document.querySelectorAll('.hvr-bounce-out');
        itens.forEach(function (e) {
            $(e).on("click", function () {
                $(e).animate({ "opacity": "0" }, "fast");
                $(e).animate({ "opacity": "1" }, "fast");
            })
        })
    }, 1000)
}

const routes = {
    404: "/pages/404.html",
    "": "/pages/inicio.html",
    "home": "/pages/home.html",
    "reclamacao": "/pages/reclamacao.html",
    "privacidade": "/pages/privacidade.html",
    "conta": "/pages/conta.html",
    "definicoes": "/pages/definicoes.html",
    "categoria": "/pages/categoria.html",
    "mesaIndisponivel": "/pages/mesaIndisponivel.html",
    "mesas": "/pages/mesas.html",
    "menu": "/pages/menu.html",
    "produtos": "/pages/produtos.html",


    "inicio": "/pages/inicio.html",
    "donorestaurante": "/pages/donorestaurante.html",
    "cliente": "/pages/cliente.html"
}

const handleLocation = async () => {
    loader.abrir();
    document.querySelector(".corpo").innerHTML = "";
    //const path = window.location.pathname;
    var path = (new URLSearchParams(window.location.search).toString().split("=")[0]);
    const hash = window.location.hash;
    var restaurante = "";

    const route = routes[path] || routes[404];
    if (routes[path]) {
        //console.info("Rota encontrada: "+path);
    } else {
        restaurante = path;
        //console.warn("Rota não encontrada: "+path);
    }
    const html = await fetch(route).then(function (data) {
        var res = data.text();
        res.then(function (ui) {
            try {

                document.querySelector(".corpo").innerHTML = ui;
                //console.error(ui);
            } catch (error) {
                //console.error("Erro ao carregar a rota: "+error);

            }

            if (path == restaurante) {
                menu.fechar();
                var conta = localStorage.getItem("mesa");

                if (conta) {

                    vaiTela("?home");
                    return;
                } else {
                    //localStorage.clear();
                }
                var query = (new URLSearchParams(window.location.search).toString().split("="));
                //console.info(hash.split("#")[1]);
                //if(query[0] == "menu"){
                //vaiTela("menu#"+hash.split("#")[1]);
                //return;
                //}
                if (hash.split("#")[1]) {
                    document.querySelector(".corpo").innerHTML = uiEntrar;

                    Requests.slidePub().then(() => {

                        var slide = JSON.parse(localStorage.getItem("slide"));
                        document.querySelector(".corpo").prepend((new debliwuislideimg($, slide)));
                        Requests.entrar().then(() => {
                            setTimeout(function () {
                                loader.fechar();
                            }, 1000)
                        });
                    })
                    return;
                }

                if ((new URLSearchParams(window.location.search).toString().split("=")[0])) {
                    document.querySelector(".corpo").innerHTML = uiMenu;

                    Requests.slidePub().then(() => {
                        var slide = JSON.parse(localStorage.getItem("slide"));
                        document.querySelector(".corpo").prepend((new debliwuislideimg($, slide)));
                        Requests.verMenu((new URLSearchParams(window.location.search).toString().split("=")[0])).then(() => {
                            setTimeout(function () {
                                loader.fechar();
                            }, 1000)
                        });
                    });
                    return;
                } else {
                    document.querySelector(".corpo").innerHTML = ui /* uiSimples */;

                    document.querySelector(".slide-inicio").prepend((new debliwuislideimg($, [
                        `<h2 style="text-align:center;">Do pedido ao pagamento<br>tudo sob controle.</h2>`,
                        `<h2 style="text-align:center;">Menos espera, mais satisfação.</h2>`,
                        `<h2 style="text-align:center;">O seu pedido, na palma da mão.</h2>`,
                        `<h2 style="text-align:center;">O seu restaurante merece tecnologia que simplifica e encanta!</h2>`
                    ], 1, false, 1500, 3200)));
                    document.querySelector(".slide-inicio").append((new debliwuislideimg($, [
                        `<img src="images/1.png" style="width:100%;">`,
                        `<img src="images/2.png" style="width:100%;">`,
                        `<img src="images/3.png" style="width:100%;">`,
                        `<img src="images/4.png" style="width:100%;">`,
                        `<img src="images/5.png" style="width:100%;">`
                    ], 1, true, 1000, 3000)));
                    loader.fechar();
                    return;
                }
            }
            if (path == "reclamacao") {

                Funcoes.reclamou().then(() => {
                    setTimeout(function () {
                        loader.fechar();
                    }, 1000)
                });
            }


            if (hash == "") {

            }
            if (hash == "#categoria") {

            }

            if (path == "home") {

                Requests.slidePub().then(() => {

                    menu.abrir();
                    var slide = JSON.parse(localStorage.getItem("slide"));
                    document.querySelector(".corpo").prepend((new debliwuislideimg($, slide)));
                    Requests.verProdutos().then(() => {
                        setTimeout(function () {
                            loader.fechar();
                        }, 1000)
                    });
                });

            }
            if (path == "menu") {

                menu.fechar();
                Requests.slidePub().then(() => {
                    var slide = JSON.parse(localStorage.getItem("slide"));
                    document.querySelector(".corpo").prepend((new debliwuislideimg($, slide)));

                    Requests.verMenu(hash.split("#")[1]).then(() => {
                        setTimeout(function () {
                            loader.fechar();
                        }, 1000)
                    });



                });

            }
            if (path == "conta") {
                Requests.verConta().then(() => {
                    setTimeout(function () {
                        loader.fechar();
                    }, 1000)
                });

            }
            if (path == "categoria") {
                if (hash) {

                    Funcoes.renderProduto(hash.split("#")[1]).then(() => {
                        setTimeout(function () {
                            loader.fechar();
                        }, 1000)
                    });

                }

            }
            if (path == "produtos") {
                if (hash) {

                    Funcoes.mostraProduto(hash.split("#")[1]).then(() => {
                        setTimeout(function () {
                            loader.fechar();
                        }, 1000)
                    });

                }

            }
            if (path == "mesaIndisponivel") {

                setTimeout(function () {


                    loader.fechar();
                }, 1000);

            }
            if (path == "mesas") {
                Requests.verMesas(((window.location.hash).split("#")[1])).then(() => {
                    setTimeout(function () {
                        loader.fechar();
                    }, 1000)
                });
            }





            if (path == "inicio") {

                document.querySelector(".slide-inicio").prepend((new debliwuislideimg($, [
                    `<h2 style="text-align:justify;">Do pedido ao pagamento, tudo sob controle.</h2>`,
                    `<h2 style="text-align:justify;">Menos espera, mais satisfação.</h2>`,
                    `<h2 style="text-align:justify;">O seu pedido, na palma da mão.</h2>`,
                    `<h2 style="text-align:justify;">O seu restaurante merece tecnologia que simplifica e encanta!</h2>`
                ], 1, false, 1500, 3200)));
                document.querySelector(".slide-inicio").append((new debliwuislideimg($, [
                    `<img src="images/1.png" style="width:100%;">`,
                    `<img src="images/2.png" style="width:100%;">`,
                    `<img src="images/3.png" style="width:100%;">`,
                    `<img src="images/4.png" style="width:100%;">`,
                    `<img src="images/5.png" style="width:100%;">`
                ], 1, true, 1000, 3000)));
                setTimeout(function () {
                    //Requests.verMesas(((window.location.hash).split("#")[1]));
                    loader.fechar();
                }, 1000);

            }



            /*     if (path == "cliente") {
                    
                    document.querySelector(".slide-cima").append((new debliwuislideimg($, [
                        `<h2 style="text-align:justify;">Do pedido ao pagamento, tudo sob controle.</h2>`,
                        `<h2 style="text-align:justify;">Menos espera, mais satisfação.</h2>`,
                        `<h2 style="text-align:justify;">O seu pedido, na palma da mão.</h2>`,
                        `<h2 style="text-align:justify;">O seu restaurante merece tecnologia que simplifica e encanta!</h2>`
                        ],1, true, 1000, 3000)));
                    document.querySelector(".slide-inicio").append((new debliwuislideimg($, [
                        `<h2 style="text-align:justify;">Do pedido ao pagamento, tudo sob controle.</h2>`,
                        `<h2 style="text-align:justify;">Menos espera, mais satisfação.</h2>`,
                        `<h2 style="text-align:justify;">O seu pedido, na palma da mão.</h2>`,
                        `<h2 style="text-align:justify;">O seu restaurante merece tecnologia que simplifica e encanta!</h2>`
                        ],1, true, 1000, 3000)));
                    setTimeout(function () {
                        //Requests.verMesas(((window.location.hash).split("#")[1]));
                        loader.fechar();
                    }, 1000);
    
                }
    
                
    
                if (path == "donorestaurante") {
                    
                    
                    document.querySelector(".slide-inicio").append((new debliwuislideimg($, [
                        `<h2 style="font-weight:400;text-align:center;">Do pedido ao pagamento, tudo sob controle.</h2>`,
                        `<h2 style="font-weight:400;text-align:center;">Menos espera, mais satisfação.</h2>`,
                        `<h2 style="font-weight:400;text-align:center;">O seu pedido, na palma da mão.</h2>`,
                        `<h2 style="font-weight:400;text-align:center;">O seu restaurante merece tecnologia que simplifica e encanta!</h2>`
                        ],1, true, 1000, 3000)));
                    setTimeout(function () {
                        //Requests.verMesas(((window.location.hash).split("#")[1]));
                        loader.fechar();
                    }, 1000);
    
                } */


        });

    })


}



document.addEventListener("DOMContentLoaded", () => {
    window.onpopstate = handleLocation;
    window.route = route;

    if (!localStorage.getItem("mesa")) {
        localStorage.clear();
    }
})

window.onload = function() {
    setTimeout(function () {
        handleLocation();
    }, 1000);
}
//anima();