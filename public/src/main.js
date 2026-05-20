const $LINK_NAV = document.querySelectorAll('.header__link')

const STYLE_DISABLE_PAGE = 'display--none'

let currentPage = document.querySelector('.page:not(.display--none)')

const activatePage = (selectedPage) => {
  
  if (currentPage === selectedPage) return

  currentPage.classList.add(STYLE_DISABLE_PAGE)
  selectedPage.classList.remove(STYLE_DISABLE_PAGE)

  currentPage = selectedPage
}

$LINK_NAV.forEach($link => {
  const pageID = $link.dataset.target
  const $page = document.getElementById(pageID)
  
  if ($page !== null) $link.addEventListener('click', () => activatePage($page))
})
