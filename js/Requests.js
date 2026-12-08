var Requests = {
    esse: this,
    "verMenu": function (restaurante) {
        return new Promise((resolve, reject) => {
            $.ajax({
                url: api + "/verProdutos.php",
                cache: false,
                method: "GET",
                data: { restaurante: restaurante },
                success: function (data) {
                    try {
                        var res = JSON.parse(data);
                        if (res.ok) {
                            tabelaProdutos.setItem("produtos", res.payload);
                            var ui = ``;
                            var categorias = Object.keys(res.payload);
                            categorias.forEach(function (el) {
                                ui += `<button class="btn btn-info btn-lg form-control botaocard hvr-bounce-out" onclick='vaiTela("?produtos#${el}")'>${el}</button>`;
                            });
                            $("#render").html(ui);
                            resolve(res.payload);
                        } else {
                            reject(new Error("Falha ao carregar menu"));
                        }
                    } catch (err) {
                        reject(err);
                    }
                },
                error: function (xhr, status, err) {
                    reject(new Error(status || err || 'Erro na requisição'));
                }
            });
        });
    },
    "verProdutos": function () {
        return new Promise((resolve, reject) => {
            $.ajax({
                url: api + "/verProdutos.php",
                cache: false,
                method: "GET",
                data: { restaurante: localStorage.getItem("restaurante") },
                success: function (data) {
                    try {
                        console.log(data);
                        var res = JSON.parse(data);
                        if (res.ok) {
                            tabelaProdutos.setItem("produtos", res.payload);
                            var ui = ``;
                            var categorias = Object.keys(res.payload);
                            categorias.forEach(function (el) {
                                ui += `<button class="btn btn-info btn-lg form-control botaocard hvr-bounce-out" onclick='vaiTela("?categoria#${el}")'>${el}</button>`;
                            });
                            $("#render").html(ui);
                            resolve(res.payload);
                        } else {
                            reject(new Error("Falha ao carregar produtos"));
                        }
                    } catch (err) {
                        reject(err);
                    }
                },
                error: function (xhr, status, err) {
                    reject(new Error(status || err || 'Erro na requisição'));
                }
            });
        });
    },

    "entrar": function () {
        return new Promise((resolve, reject) => {
            
            const hash = window.location.hash;
            var num = hash.split("#")[1];
            var restaurante = Funcoes.urlParam();
            localStorage.setItem("restaurante", restaurante);
            this.verProdutos();
            $.get(api + "/entrar.php", { mesa: num, restaurante: restaurante })
                .done(function (data) {
                    try {
                        var res = JSON.parse(data);
                        if (res.ok) {
                            notificacao.sms("Insira o nome para usar a mesa...");
                            localStorage.setItem("restaurante", restaurante);
                            
                            resolve(res);
                        } else {
                            localStorage.setItem("mesaindisponivel", num);
                            vaiTela("?mesaIndisponivel#" + restaurante);
                            
                            reject(new Error('Mesa indisponível'));
                        }
                    } catch (error) {
                        
                        reject(error);
                    }
                })
                .fail(function (err) {
                    
                    reject(err);
                });
        });
    },
    "usarMesa": function () {
        return new Promise((resolve, reject) => {
            const hash = window.location.hash;
            var num = hash.split("#")[1];
            var restaurante = Funcoes.urlParam();
            var nome = document.querySelector("#nome-mesa").value;
            var restaurante = localStorage.getItem("restaurante");
            if (nome.length < 6) {
                notificacao.sms("O nome deve ter pelo menos 6 caracteres", 1)
                reject(new Error('Nome muito curto'));
                return;
            }
            
            $.get(api + "/usarMesa.php", { mesa: num, nome: nome, restaurante: restaurante })
                .done(function (data) {
                    try {
                        var res = JSON.parse(data);
                        if (res.ok) {
                            localStorage.setItem("conta", res.payload.idconta);
                            localStorage.setItem("mesa", res.payload.mesa);
                            localStorage.setItem("descricao", res.payload.descricao);
                            localStorage.setItem("quando", res.payload.quando);
                            localStorage.setItem("nome", nome);
                            localStorage.setItem("fechado", "");
                            localStorage.setItem("restaurante", restaurante);
                            setTimeout(function () {
                                menu.shadowRoot.querySelector(".user p").innerHTML = nome + '<br> Mesa ' + num;
                            }, 1000)
                            vaiTela("?home");
                            
                            resolve(res.payload);
                        } else {
                            
                            notificacao.sms(res.payload, 1);
                            vaiTela("?mesas#" + restaurante);
                            reject(new Error(res.payload || 'Falha ao usar mesa'));
                        }
                    } catch (err) {
                        
                        reject(err);
                    }
                })
                .fail(function (err) {
                    
                    reject(err);
                });
        });
    },

    "reclamar": function () {

    },
    "pullingPedidos": function () {
        return new Promise((resolve, reject) => {
            var esse = this;
            setInterval(function () {
                $.ajax({
                    url: api + "/pullingPedido.php",
                    cache: false,
                    method: "GET",
                    data: { conta: localStorage.getItem("conta"), restaurante: localStorage.getItem("restaurante") },
                    success: function (data) {
                        try {
                            console.info(data);

                            var contaatual = localStorage.getItem("contaatual");
                            var contanova = data;

                            if (contaatual != contanova) {
                                notificacao.sms("Atenção às notificações", 1);
                                $(".conta").html("");
                                esse.verConta();
                                tabelaPedidos.setItem("contaatual", JSON.parse(contanova));
                                localStorage.setItem("contaatual", (contanova));
                            }
                        } catch (err) {
                            console.error(err);
                        }
                    },
                    error: function (xhr, status, err) {
                        console.error('Erro pullingPedidos:', status || err);
                    }
                });
            }, 5000);
            resolve(true);
        });
    },
    "pullingConta": function () {
        return new Promise((resolve, reject) => {
            setInterval(function () {
                var restaurante = localStorage.getItem("restaurante");
                $.ajax({
                    url: api + "/pullingMesa.php",
                    cache: false,
                    method: "GET",
                    data: { mesa: localStorage.getItem("mesa"), restaurante: restaurante },
                    success: function (data) {
                        try {
                            var res = JSON.parse(data);
                            if (res.ok) {
                                if (res.payload.ocupada == "0") {
                                    localStorage.removeItem("conta");
                                    localStorage.removeItem("mesa");
                                    localStorage.removeItem("descricao");
                                    localStorage.removeItem("quando");
                                    localStorage.removeItem("fechado");
                                    localStorage.removeItem("reclamou");
                                    tabelaCarrinho.clear();
                                    menu.fechar();
                                    vaiTela("?mesas#" + restaurante);
                                }
                                document.querySelector("title").innerHTML = res.restaurante;
                            } else {
                                
                            }
                        } catch (err) {
                            console.error('Erro pullingConta:', err);
                        }
                    },
                    error: function (xhr, status, err) {
                        console.error('Erro na requisição pullingConta:', status || err);
                    }
                });
            }, 5000);
            resolve(true);
        });
    }
    ,
    "pedir": function () {
        loader.abrir();
        return new Promise((resolve, reject) => {
            
            tabelaCarrinho.length().then(function (numberOfKeys) {
                setTimeout(function () {
                    var zero = [];
                    tabelaCarrinho.iterate(function (valor, chave, iterationNumber) {
                        valor.itemnum = Date.now();
                        zero.push(valor);
                        if (iterationNumber == numberOfKeys) {
                            return zero;
                        }
                    }).then(function (zero) {
                        try {
                            console.log(zero);
                            var total = document.querySelector(".carrinhoTotal").innerHTML;
                            var itens = JSON.stringify(zero);
                            var conta = localStorage.getItem("conta");
                            var restaurante = localStorage.getItem("restaurante");
                            $.post(api + "/pedir.php", { conta: conta, itens: itens, total: total, restaurante: restaurante })
                                .done(function (data) {
                                    try {
                                        console.log(data);
                                        var res = JSON.parse(data);
                                        if (res.ok) {
                                            notificacao.sms("O seu pedido esta a ser processado");
                                            tabelaCarrinho.clear();
                                            Funcoes.carrinho();
                                            var closeBtn = document.querySelector('button.btn-close');
                                            if (closeBtn) closeBtn.click();
                                            
                                            resolve(res);
                                            loader.fechar();
                                        } else {
                                            
                                            reject(new Error('Falha ao enviar pedido'));
                                            loader.fechar();
                                        }
                                    } catch (err) {
                                        
                                        reject(err);
                                        loader.fechar();
                                    }
                                })
                                .fail(function (err) {
                                    
                                    reject(err);
                                    loader.fechar();
                                });
                        } catch (err) {
                            
                            reject(err);
                            loader.fechar();    
                        }
                    })
                }, 1000)
            }).catch(function (err) {
                
                reject(err);
                loader.fechar();
            });
        });
    },

    "verConta": function () {
        return new Promise((resolve, reject) => {
            var conta = localStorage.getItem("conta");
            var restaurante = localStorage.getItem("restaurante");
            var totalConta = 0;
            var pedidosAceites = 0;
            $.ajax({
                url: api + "/verConta.php",
                cache: false,
                method: "GET",
                data: { conta: localStorage.getItem("conta"), restaurante: localStorage.getItem("restaurante") },
                success: function (data) {
                    try {
                        var res = JSON.parse(data);
                        console.log(res);
                        ((res.payload)).forEach(element => {
                            var itens = (element.itens);
                            var htmlItem = $("<div></div>");
                            try {
                                itens.forEach(elemento => {
                                    var html = $(`<div class="card  mb-1" style="position: relative;border-radius: 0;display:block;">
                                <div style="padding:2px 5px;">
                                    <div class="row d-flex justify-content-between align-items-center" style="background:none;">
                                        <div class="col-md-3 col-lg-3 col-xl-3" style="margin:0">
                                            <p class="lead fw-normal" style="font-size:15px;margin:0">${(elemento.nome)}</p>
                                        </div>
                                        <div class="col-md-3 col-lg-2 col-xl-2 offset-lg-1">
                                            <div style="display:flex;justify-content: space-between;align-items: center;margin:0;font-size:14px">
                                                <h5 class="mb-0" style="font-weight:normal;margin:0;font-size:15px;">${(elemento.preco)}</h5>
                                                <h5 class="mb-0 total" style="margin:0;font-size:15px;">${(elemento.qtd)}</h5>
                                                <h5 class="mb-0 total" style="margin:0;font-size:15px;">${(elemento.total)}</h5>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                </div>`)[0];

                                    htmlItem.append(html);
                                });
                                var aceite = "";
                                if (element.aceite == 1) {
                                    totalConta += Number(element.total);
                                    pedidosAceites += 1;
                                    aceite = "#0dcaf050";
                                } else {
                                    aceite = "#77000050";
                                }


                                var aceiteLabel = (element.aceite) ? "Aceite" : "";
                                var pedido = $(`<div style="display:block;width:100%;padding:1%;border:1px solid #eaeaea;margin:20px 0;background:${aceite}">
                                <h3 style="float:right;font-size:15px;font-weight:bold;">${(element.total)}</h3>
                                <h3 style="text-align:left;font-size:15px;margin:0">Itens: ${(itens.length)}</h3>
                                <h3 style="text-align:left;font-size:10px;margin:0">${(element.quando)}</h3>
                        </div>`);
                                pedido.append(htmlItem);

                                $(".conta").append(pedido);
                            } catch (error) {

                            }
                        });
                        var details = `<p><span class="qtd">${pedidosAceites}</span> pedidos aceites</p>
                                    <p>Total: <span class="total">${totalConta}</span></p>`;
                        $(".details-conta").html(details);
                        resolve(res.payload);
                    } catch (err) {
                        reject(err);
                    }
                },
                error: function (xhr, status, err) {
                    reject(new Error(status || err || 'Erro na requisição'));
                }
            });
        });
    },
    "fazReclamacao": function () {
        loader.abrir();
        return new Promise((resolve, reject) => {
            var telefone = document.querySelector("#rec_telefone").value;
            var email = document.querySelector("#rec_email").value;
            var detalhes = document.querySelector("#rec_detalhes").value;
            var nome = localStorage.getItem("nome");
            var restaurante = localStorage.getItem("restaurante");
            if (telefone.length < 5 || email.length < 5 || detalhes.length < 5) {
                notificacao.sms("Preenca todos campos.");
                reject(new Error('Preencha todos os campos'));
                return;
            }

            $.post(api + "/fazReclamacao.php", { telefone: telefone, email: email, detalhes: detalhes, nome: nome, restaurante: restaurante })
                .done(function (data) {
                    try {
                        var res = JSON.parse(data);
                        if (res.ok) {
                            localStorage.setItem("reclamou", "sim");
                            notificacao.sms("A sua reclamacao esta a ser processada.");
                            vaiTela("?ome");
                            resolve(res);
                        } else {
                            
                            reject(new Error('Falha ao enviar reclamacao'));
                        }
                    } catch (err) {
                        reject(err);
                    }
                })
                .fail(function (err) {
                    reject(err);
                });
        });
    },
    "verMesas": function (res) {
        return new Promise((resolve, reject) => {
            $.get(api + "/verMesas.php", { usuario: res })
                .done(function (data) {
                    try {
                        var res = JSON.parse(data);
                        if (res.ok) {
                            const hash = window.location.hash;
                            var usuario = hash.split("#")[1];

                            $uiTopo = `<img src="${(api)}/img/${((res.restaurante).img)}">
                            <h2>${((res.restaurante).nome)}</h2>`;

                            $(".topo").html($uiTopo);
                            (res.payload).forEach((element) => {
                                var vip = Number(element.vip) ? "VIP" : "";
                                if (Number(element.ocupada)) {
                                    var el = $(`<div class="mesas">
                                                <p class="vipmesa">${vip}</p>
                                                <p class="numeromesa">${element.numeromesa}</p>
                                            </div>`)
                                } else {
                                    var el = $(`<div class="mesas">
                                                <span onclick='vaiTela(\`?${usuario}#${element.numeromesa}\`)'>
                                                <p class="vipmesa">${vip}</p>
                                                <p class="numeromesa">${element.numeromesa}</p>
                                            </span>
                                        </div>`)
                                }

                                $("#render").append(el);
                            })
                            resolve(res.payload);
                        } else {
                            
                            reject(new Error('Falha ao carregar mesas'));
                        }
                    } catch (err) {
                        reject(err);
                    }
                })
                .fail(function (err) {
                    reject(err);
                });
        });
    },
    "slidePub": function () {
        return new Promise((resolve, reject) => {
            const restaurante = Funcoes.urlParam();

            $.get(api + "/slidePub.php", { usuario: restaurante })
                .done(function (data) {
                    try {
                        const res = JSON.parse(data);

                        if (!res.ok) {
                            reject(new Error("Erro ao buscar slides e publicidades"));
                            return;
                        }

                        let slides = [];
                        try {
                            const parsed = JSON.parse(res.slide);
                            slides = parsed.map((element) => `<img src="${api}/img/${element}">`);
                        } catch (err) {
                            // se não conseguir parsear, mantém slides vazios
                            slides = [];
                        }

                        localStorage.setItem("slide", JSON.stringify(slides));
                        localStorage.setItem("pub", res.pub);
                        localStorage.setItem("logo", res.logo);

                        resolve({ slides: slides, pub: res.pub, logo: res.logo });
                    } catch (error) {
                        reject(new Error("Erro ao processar dados de slides: " + error.message));
                    }
                })
                .fail(function (err) {
                    reject(new Error("Erro na requisição: " + (err.statusText || err)));
                });
        });
    },
    "acederConta": function () {
        loader.abrir();
        return new Promise((resolve, reject) => {
            var codigoconta = document.querySelector("#codigoconta").value;
            var restaurante = localStorage.getItem("restaurante");
            var mesa = localStorage.getItem("mesaindisponivel");

            
            $.get(api + "/acederConta.php", { mesa: mesa, codigoconta: codigoconta, restaurante: restaurante })
                .done(function (data) {
                    try {
                        var res = JSON.parse(data);
                        if (res.ok) {
                            localStorage.setItem("conta", res.payload.idconta);
                            localStorage.setItem("mesa", mesa);
                            localStorage.setItem("descricao", res.payload.descricao);
                            localStorage.setItem("quando", res.payload.quando);
                            localStorage.setItem("nome", res.payload.nome);
                            localStorage.setItem("fechado", "");
                            localStorage.setItem("restaurante", restaurante);
                            setTimeout(function () {
                                menu.shadowRoot.querySelector(".user p").innerHTML = res.payload.nome + '<br> Mesa ' + mesa;
                            }, 1000)
                            vaiTela("?home");
                            
                            resolve(res.payload);
                        } else {
                            loader.fechar();
                            notificacao.sms(res.payload, 1);
                            reject(new Error('Falha ao aceder conta'));
                        }
                    } catch (err) {
                        loader.fechar();
                        notificacao.sms("Falha ao aceder", 1);
                        reject(err);
                    }
                })
                .fail(function (err) {
                    notificacao.sms("Falha ao aceder", 1);
                    loader.fechar();
                    reject(err);
                });
        });
    },
}